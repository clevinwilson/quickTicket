import request from 'supertest';
import { expect, it } from "vitest";
import app from '../../app.ts';
import { signin } from '../../test/auth-helper.ts';
import { Ticket } from '../../models/ticket.model.ts';

it('has a route handler for POST /api/tickets', async () => {
    const res = await request(app)
        .post('/api/tickets')
        .send({});
    
    expect(res.status).not.toEqual(404)

});

it('can only be accessed by signed-in users', async () => {
    await request(app)
        .post('/api/tickets')
        .send({})
        .expect(401)
});

it('returns a status other than 401 if the user is signed in', async () => {
    const res = await request(app)
        .post('/api/tickets')
        .set('Cookie', signin())
        .send({});

    expect(res.status).not.toEqual(401);
});

it('returns an error if an invalid title is provided', async () => {
    await request(app)
        .post('/api/tickets')
        .set('Cookie', signin())
        .send({
            title: '',
            price: 10
        })
        .expect(400);

    await request(app)
        .post('/api/tickets')
        .set('Cookie', signin())
        .send({
            price: 10
        })
        .expect(400);
});

it('returns an error if an invalid price is provided', async () => {
     await request(app)
        .post('/api/tickets')
        .set('Cookie', signin())
        .send({
            title: 'title ',
            price: '-10'
        })
        .expect(400);

    await request(app)
        .post('/api/tickets')
        .set('Cookie', signin())
        .send({
            title: 'title '
        })
        .expect(400);
});

it('creates a ticket if valid title and price are provided', async () => {
    let tickets = await Ticket.find({});
    expect(tickets.length).toEqual(0);

    const title = 'title';
    const price = '20';

    await request(app)
        .post('/api/tickets')
        .set('Cookie', signin())
        .send({
            title,
            price
        })
        .expect(201);

    tickets = await Ticket.find({});
    expect(tickets.length).toEqual(1);
    expect(tickets[0]?.title).toEqual(title);
    expect(tickets[0]?.price).toEqual(Number(price));
});