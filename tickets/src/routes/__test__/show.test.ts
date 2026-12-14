import { it, expect } from "vitest";
import mongoose from "mongoose";
import app from "../../app.ts";
import request from "supertest";
import { signin } from "../../test/auth-helper.ts";

it('returns a 404 if the ticket is not found', async () => {
    const id = new mongoose.Types.ObjectId().toHexString();

    await request(app)
        .get(`/api/tickets/${id}`)
        .send()
        .expect(404)
})

it('returns the ticket if the ticket is found', async () => {

    const title = 'concert';
    const price = '20';

    const ticketResponse = await request(app)
        .post('/api/tickets')
        .set('Cookie', signin())
        .send({
            title,
            price
        })
        .expect(201)

    const ticketId = ticketResponse.body.data.ticket.id;

    const ticketRes = await request(app)
        .get(`/api/tickets/${ticketId}`)
        .send()
        .expect(200)

    expect(ticketRes.body.data.ticket.title).toEqual(title);
    expect(ticketRes.body.data.ticket.price).toEqual(Number(price));
})

it('returns a 400 if the ticket id is invalid', async () => {
    await request(app)
        .get('/api/tickets/not-a-valid-id')
        .send()
        .expect(400)
})
