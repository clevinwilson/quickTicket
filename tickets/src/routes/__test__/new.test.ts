import request from 'supertest';
import { expect, it, vi } from "vitest";
import { producer } from '../../kafka.ts';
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
            price: -10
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
    const price = 20;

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
    expect(tickets[0]?.price).toEqual(price);
});

it('publishes a ticket.created event', async () => {
    const res = await request(app)
        .post('/api/tickets')
        .set('Cookie', signin())
        .send({ title: 'concert', price: 20 })
        .expect(201);

    const ticket = res.body.data.ticket;

    expect(producer.send).toHaveBeenCalledTimes(1);

    const call = vi.mocked(producer.send).mock.calls[0]![0] as any;
    expect(call.topic).toEqual('ticket.created');
    expect(call.messages[0].key).toEqual(ticket.id);
    expect(JSON.parse(call.messages[0].value)).toEqual({
        id: ticket.id,
        title: 'concert',
        price: 20,
        userId: ticket.userId,
        version: 0,
    });
});

it('does not publish an event if the request is invalid', async () => {
    await request(app)
        .post('/api/tickets')
        .set('Cookie', signin())
        .send({ title: '', price: 20 })
        .expect(400);

    expect(producer.send).not.toHaveBeenCalled();
});


it('rolls back the ticket if something fails inside the transaction', async () => {
    const realCreate = Ticket.create.bind(Ticket) as (...args: any[]) => Promise<any>;

    // Let create() really write the ticket (inside the transaction), then fail
    vi.spyOn(Ticket, 'create').mockImplementationOnce((async (...args: any[]) => {
        await realCreate(...args);
        throw new Error('boom');
    }) as any);

    await request(app)
        .post('/api/tickets')
        .set('Cookie', signin())
        .send({ title: 'concert', price: 20 })
        .expect(500);

    expect(await Ticket.countDocuments()).toEqual(0); // the write was undone
    expect(producer.send).not.toHaveBeenCalled();
});
