import request from 'supertest';
import mongoose from 'mongoose';
import { expect, it, vi } from "vitest";
import { OrderStatus } from '@quickticket/common';

import app from '../../app.ts';
import { signin } from '../../test/auth-helper.ts';
import { buildTicket } from '../../test/ticket-helper.ts';
import { Order } from '../../models/order.model.ts';
import { producer } from '../../kafka.ts';

const createOrder = async (cookie: string[]) => {
    const ticket = await buildTicket();

    const res = await request(app)
        .post('/api/orders')
        .set('Cookie', cookie)
        .send({ ticketId: ticket.id })
        .expect(201);

    return res.body.data.order.id as string;
};

it('returns 401 if the user is not signed in', async () => {
    const id = new mongoose.Types.ObjectId().toHexString();

    await request(app).patch(`/api/orders/${id}/cancel`).expect(401);
});

it('returns a 400 if the order id is invalid', async () => {
    await request(app)
        .patch('/api/orders/not-a-valid-id/cancel')
        .set('Cookie', signin())
        .expect(400);
});

it('returns a 404 if the order is not found', async () => {
    const id = new mongoose.Types.ObjectId().toHexString();

    await request(app)
        .patch(`/api/orders/${id}/cancel`)
        .set('Cookie', signin())
        .expect(404);
});

it('returns a 403 if the order belongs to another user, and leaves it untouched', async () => {
    const id = await createOrder(signin('owner@test.com'));

    await request(app)
        .patch(`/api/orders/${id}/cancel`)
        .set('Cookie', signin('other@test.com'))
        .expect(403);

    const order = await Order.findById(id);
    expect(order?.status).toEqual(OrderStatus.Created);
});

it('marks the order as cancelled instead of removing it', async () => {
    const cookie = signin();
    const id = await createOrder(cookie);

    const res = await request(app)
        .patch(`/api/orders/${id}/cancel`)
        .set('Cookie', cookie)
        .expect(200);

    expect(res.body.data.order.status).toEqual(OrderStatus.Cancelled);

    const order = await Order.findById(id);
    expect(order).not.toBeNull(); // the row is kept
    expect(order?.status).toEqual(OrderStatus.Cancelled);
});

it('returns 200 and keeps the order cancelled if it is cancelled twice', async () => {
    const cookie = signin();
    const id = await createOrder(cookie);

    await request(app).patch(`/api/orders/${id}/cancel`).set('Cookie', cookie).expect(200);
    const res = await request(app).patch(`/api/orders/${id}/cancel`).set('Cookie', cookie).expect(200);

    expect(res.body.data.order.status).toEqual(OrderStatus.Cancelled);
});

it('returns 400 if the order is already completed (paid)', async () => {
    const cookie = signin();
    const id = await createOrder(cookie);
    await Order.findByIdAndUpdate(id, { status: OrderStatus.Complete });

    await request(app)
        .patch(`/api/orders/${id}/cancel`)
        .set('Cookie', cookie)
        .expect(400);

    const order = await Order.findById(id);
    expect(order?.status).toEqual(OrderStatus.Complete); // untouched
});

it('no longer has a DELETE route', async () => {
    const cookie = signin();
    const id = await createOrder(cookie);

    await request(app).delete(`/api/orders/${id}`).set('Cookie', cookie).expect(404);
});


it('publishes an order.canceled event with the order and ticket ids', async () => {
    const cookie = signin();
    const id = await createOrder(cookie);
    const order = await Order.findById(id);
    vi.mocked(producer.send).mockClear(); // ignore the order.created event from createOrder

    await request(app).patch(`/api/orders/${id}/cancel`).set('Cookie', cookie).expect(200);

    expect(producer.send).toHaveBeenCalledTimes(1);

    const call = vi.mocked(producer.send).mock.calls[0]![0] as any;
    expect(call.topic).toEqual('order.canceled');
    expect(call.messages[0].key).toEqual(id);
    expect(JSON.parse(call.messages[0].value)).toEqual({
        id,
        ticket: { id: order?.ticket.toString() },
        version: 1, // created at 0, the cancel save bumped it
    });
});

it('publishes only once if the order is cancelled twice', async () => {
    const cookie = signin();
    const id = await createOrder(cookie);
    vi.mocked(producer.send).mockClear();

    await request(app).patch(`/api/orders/${id}/cancel`).set('Cookie', cookie).expect(200);
    await request(app).patch(`/api/orders/${id}/cancel`).set('Cookie', cookie).expect(200);

    expect(producer.send).toHaveBeenCalledTimes(1);
});

it('does not publish an event if the cancel is rejected', async () => {
    const owner = signin('owner@test.com'); // one cookie = one user id
    const id = await createOrder(owner);
    vi.mocked(producer.send).mockClear();

    // someone else's order
    await request(app).patch(`/api/orders/${id}/cancel`).set('Cookie', signin('other@test.com')).expect(403);

    // a paid order
    await Order.findByIdAndUpdate(id, { status: OrderStatus.Complete });
    await request(app).patch(`/api/orders/${id}/cancel`).set('Cookie', owner).expect(400);

    expect(producer.send).not.toHaveBeenCalled();
});
