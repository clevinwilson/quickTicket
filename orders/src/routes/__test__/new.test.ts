import request from 'supertest';
import mongoose from 'mongoose';
import { expect, it, vi } from "vitest";
import { OrderStatus } from '@quickticket/common';

import app from '../../app.ts';
import { signin } from '../../test/auth-helper.ts';
import { buildTicket } from '../../test/ticket-helper.ts';
import { Order } from '../../models/order.model.ts';
import { producer } from '../../kafka.ts';

it('has a route handler for POST /api/orders', async () => {
    const res = await request(app)
        .post('/api/orders')
        .send({});

    expect(res.status).not.toEqual(404);
});

it('can only be accessed by signed-in users', async () => {
    await request(app)
        .post('/api/orders')
        .send({})
        .expect(401);
});

it('returns a status other than 401 if the user is signed in', async () => {
    const res = await request(app)
        .post('/api/orders')
        .set('Cookie', signin())
        .send({});

    expect(res.status).not.toEqual(401);
});

it('returns an error if the ticketId is missing or invalid', async () => {
    await request(app)
        .post('/api/orders')
        .set('Cookie', signin())
        .send({})
        .expect(400);

    await request(app)
        .post('/api/orders')
        .set('Cookie', signin())
        .send({ ticketId: 'not-a-valid-id' })
        .expect(400);
});

it('returns 404 if the ticket does not exist', async () => {
    await request(app)
        .post('/api/orders')
        .set('Cookie', signin())
        .send({ ticketId: new mongoose.Types.ObjectId().toHexString() })
        .expect(404);
});

it('returns 400 if the ticket is already reserved', async () => {
    const ticket = await buildTicket();

    await request(app)
        .post('/api/orders')
        .set('Cookie', signin('first@test.com'))
        .send({ ticketId: ticket.id })
        .expect(201);

    const res = await request(app)
        .post('/api/orders')
        .set('Cookie', signin('second@test.com'))
        .send({ ticketId: ticket.id })
        .expect(400);

    expect(res.body.message).toEqual('Ticket is already reserved');
});

it('reserves a ticket again once its order is cancelled', async () => {
    const ticket = await buildTicket();
    const cookie = signin();

    const first = await request(app)
        .post('/api/orders')
        .set('Cookie', cookie)
        .send({ ticketId: ticket.id })
        .expect(201);

    await request(app)
        .patch(`/api/orders/${first.body.data.order.id}/cancel`)
        .set('Cookie', cookie)
        .expect(200);

    await request(app)
        .post('/api/orders')
        .set('Cookie', signin('second@test.com'))
        .send({ ticketId: ticket.id })
        .expect(201);
});

it('creates an order for an available ticket', async () => {
    const ticket = await buildTicket('concert', 20);
    const cookie = signin();

    expect(await Order.countDocuments()).toEqual(0);

    const res = await request(app)
        .post('/api/orders')
        .set('Cookie', cookie)
        .send({ ticketId: ticket.id })
        .expect(201);

    const order = res.body.data.order;
    expect(order.status).toEqual(OrderStatus.Created);
    expect(order.ticket.id).toEqual(ticket.id); // the ticket is populated, not just an id
    expect(order.ticket.title).toEqual('concert');
    expect(order.ticket.price).toEqual(20);

    const orders = await Order.find({});
    expect(orders.length).toEqual(1);
    expect(orders[0]?.status).toEqual(OrderStatus.Created);
    expect(orders[0]?.ticket.toString()).toEqual(ticket.id);
});

it('sets the order to expire about 15 minutes from now', async () => {
    const ticket = await buildTicket();
    const before = Date.now();

    const res = await request(app)
        .post('/api/orders')
        .set('Cookie', signin())
        .send({ ticketId: ticket.id })
        .expect(201);

    const msUntilExpiry = new Date(res.body.data.order.expiresAt).getTime() - before;
    expect(msUntilExpiry).toBeGreaterThan(14 * 60 * 1000);
    expect(msUntilExpiry).toBeLessThan(16 * 60 * 1000);
});


it('publishes an order.created event', async () => {
    const ticket = await buildTicket('concert', 20);
    const userId = new mongoose.Types.ObjectId().toHexString();

    const res = await request(app)
        .post('/api/orders')
        .set('Cookie', signin('test@test.com', userId))
        .send({ ticketId: ticket.id })
        .expect(201);

    const order = res.body.data.order;

    expect(producer.send).toHaveBeenCalledTimes(1);

    const call = vi.mocked(producer.send).mock.calls[0]![0] as any;
    expect(call.topic).toEqual('order.created');
    expect(call.messages[0].key).toEqual(order.id);
    expect(JSON.parse(call.messages[0].value)).toEqual({
        id: order.id,
        status: OrderStatus.Created,
        userId,
        expiresAt: order.expiresAt,
        ticket: { id: ticket.id, price: 20 },
        version: 0,
    });
});

it('does not publish an event if the order is rejected', async () => {
    const ticket = await buildTicket();

    // invalid body, unknown ticket
    await request(app).post('/api/orders').set('Cookie', signin()).send({}).expect(400);
    await request(app)
        .post('/api/orders')
        .set('Cookie', signin())
        .send({ ticketId: new mongoose.Types.ObjectId().toHexString() })
        .expect(404);

    // already reserved: only the first order publishes
    await request(app).post('/api/orders').set('Cookie', signin()).send({ ticketId: ticket.id }).expect(201);
    await request(app).post('/api/orders').set('Cookie', signin('b@test.com')).send({ ticketId: ticket.id }).expect(400);

    expect(producer.send).toHaveBeenCalledTimes(1);
});
