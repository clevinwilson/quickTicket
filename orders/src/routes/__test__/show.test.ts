import request from 'supertest';
import mongoose from 'mongoose';
import { expect, it } from "vitest";

import app from '../../app.ts';
import { signin } from '../../test/auth-helper.ts';
import { buildTicket } from '../../test/ticket-helper.ts';

const createOrder = async (cookie: string[]) => {
    const ticket = await buildTicket();

    const res = await request(app)
        .post('/api/orders')
        .set('Cookie', cookie)
        .send({ ticketId: ticket.id })
        .expect(201);

    return { ticket, order: res.body.data.order };
};

it('returns 401 if the user is not signed in', async () => {
    const id = new mongoose.Types.ObjectId().toHexString();

    await request(app).get(`/api/orders/${id}`).expect(401);
});

it('returns a 400 if the order id is invalid', async () => {
    await request(app)
        .get('/api/orders/not-a-valid-id')
        .set('Cookie', signin())
        .expect(400);
});

it('returns a 404 if the order is not found', async () => {
    const id = new mongoose.Types.ObjectId().toHexString();

    await request(app)
        .get(`/api/orders/${id}`)
        .set('Cookie', signin())
        .expect(404);
});

it('returns a 403 if the order belongs to another user', async () => {
    const { order } = await createOrder(signin('owner@test.com'));

    await request(app)
        .get(`/api/orders/${order.id}`)
        .set('Cookie', signin('other@test.com'))
        .expect(403);
});

it('returns the order with its ticket for the user who made it', async () => {
    const cookie = signin();
    const { ticket, order } = await createOrder(cookie);

    const res = await request(app)
        .get(`/api/orders/${order.id}`)
        .set('Cookie', cookie)
        .expect(200);

    expect(res.body.data.order.id).toEqual(order.id);
    expect(res.body.data.order.ticket.id).toEqual(ticket.id);
    expect(res.body.data.order.ticket.title).toEqual('concert');
});
