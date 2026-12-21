import request from 'supertest';
import { expect, it } from "vitest";

import app from '../../app.ts';
import { signin } from '../../test/auth-helper.ts';
import { buildTicket } from '../../test/ticket-helper.ts';

const createOrder = async (cookie: string[]) => {
    const ticket = await buildTicket();

    return request(app)
        .post('/api/orders')
        .set('Cookie', cookie)
        .send({ ticketId: ticket.id })
        .expect(201);
};

it('can only be accessed by signed-in users', async () => {
    await request(app).get('/api/orders').expect(401);
});

it('returns an empty list when the user has no orders', async () => {
    const res = await request(app).get('/api/orders').set('Cookie', signin()).expect(200);

    expect(res.body.data.orders).toEqual([]);
});

it('fetches only the orders of the signed-in user', async () => {
    const userOne = signin('one@test.com');
    const userTwo = signin('two@test.com');

    await createOrder(userOne);
    await createOrder(userTwo);
    await createOrder(userTwo);

    const res = await request(app).get('/api/orders').set('Cookie', userTwo).expect(200);

    expect(res.body.data.orders.length).toEqual(2);
    // each order carries its ticket details
    expect(res.body.data.orders[0].ticket.title).toEqual('concert');
    expect(res.body.data.orders[0].ticket.price).toEqual(20);
});
