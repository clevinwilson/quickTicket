import request from 'supertest';
import { expect, it } from "vitest";

import app from '../../app.ts';
import { signin } from '../../test/auth-helper.ts';

const createTicket = () => {
    return request(app)
        .post('/api/tickets')
        .set("Cookie", signin())
        .send({
            title: "tickettitle",
            price: 20
        })
}

it('can fetch a list of tickets', async () => {
    await createTicket();
    await createTicket();
    await createTicket();

    const res = await request(app).get('/api/tickets').set("Cookie", signin()).send().expect(200);

    expect(res.body.data.tickets.length).toEqual(3);
})