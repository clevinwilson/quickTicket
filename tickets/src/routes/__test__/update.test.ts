import request from 'supertest';
import mongoose from 'mongoose';
import { expect, it, vi } from 'vitest';
import { producer } from '../../kafka.ts';

import app from "../../app.ts";
import { signin } from "../../test/auth-helper.ts";
import { Ticket } from '../../models/ticket.model.ts';

it("returns 404 if the provided id does not exist", async () => {
    const id = new mongoose.Types.ObjectId().toHexString();
    await request(app).put(`/api/tickets/${id}`)
        .set("Cookie", signin())
        .send({
            title: "validtitle",
            price: 20
        })
        .expect(404);
})

const createTicket = async (cookie: string[]) => {
    const res = await request(app)
        .post('/api/tickets')
        .set("Cookie", cookie)
        .send({ title: "oldtitle", price: 20 })
        .expect(201);

    return res.body.data.ticket.id as string;
}

it("returns 401 if the user is not signed in", async () => {
    const id = new mongoose.Types.ObjectId().toHexString();

    await request(app).put(`/api/tickets/${id}`)
        .send({ title: "validtitle", price: 20 })
        .expect(401);
})

it("returns 403 if the user does not own the ticket", async () => {
    const id = await createTicket(signin());

    await request(app).put(`/api/tickets/${id}`)
        .set("Cookie", signin())
        .send({ title: "newtitle", price: 30 })
        .expect(403);
})

it("returns 400 for an invalid id, title or price", async () => {
    const cookie = signin();
    const id = await createTicket(cookie);

    await request(app).put('/api/tickets/not-a-valid-id')
        .set("Cookie", cookie)
        .send({ title: "newtitle", price: 30 })
        .expect(400);

    for (const body of [
        {},
        { title: "   ", price: 30 },
        { title: "newtitle" },
        { title: "newtitle", price: -10 },
        { title: "newtitle", price: 0 },
        { title: "newtitle", price: 10.999 },
        { title: "newtitle", price: "30" },
    ]) {
        await request(app).put(`/api/tickets/${id}`)
            .set("Cookie", cookie)
            .send(body)
            .expect(400);
    }
})

it("updates the title and price for the owner", async () => {
    const cookie = signin();
    const id = await createTicket(cookie);

    await request(app).put(`/api/tickets/${id}`)
        .set("Cookie", cookie)
        .send({ title: "newtitle", price: 30.50 })
        .expect(200);

    const res = await request(app).get(`/api/tickets/${id}`).set("Cookie", cookie).expect(200);

    expect(res.body.data.ticket.title).toEqual("newtitle");
    expect(res.body.data.ticket.price).toEqual(30.5);
})


it("publishes a ticket.updated event", async () => {
    const cookie = signin();
    const id = await createTicket(cookie);
    vi.mocked(producer.send).mockClear(); // ignore the ticket.created event from createTicket

    await request(app).put(`/api/tickets/${id}`)
        .set("Cookie", cookie)
        .send({ title: "newtitle", price: 30 })
        .expect(200);

    expect(producer.send).toHaveBeenCalledTimes(1);

    const call = vi.mocked(producer.send).mock.calls[0]![0] as any;
    expect(call.topic).toEqual("ticket.updated");
    expect(call.messages[0].key).toEqual(id);
    expect(JSON.parse(call.messages[0].value)).toMatchObject({
        id,
        title: "newtitle",
        price: 30,
        version: 1,
    });
})

it("increments the version on every update", async () => {
    const cookie = signin();
    const id = await createTicket(cookie);

    for (const expected of [1, 2, 3]) {
        vi.mocked(producer.send).mockClear();

        await request(app).put(`/api/tickets/${id}`)
            .set("Cookie", cookie)
            .send({ title: "newtitle", price: 30 + expected })
            .expect(200);

        const call = vi.mocked(producer.send).mock.calls[0]![0] as any;
        expect(JSON.parse(call.messages[0].value).version).toEqual(expected);
    }
})

it("does not publish an event if the update is rejected", async () => {
    const id = await createTicket(signin("owner@test.com"));
    vi.mocked(producer.send).mockClear();

    await request(app).put(`/api/tickets/${id}`)
        .set("Cookie", signin("other@test.com"))
        .send({ title: "newtitle", price: 30 })
        .expect(403);

    expect(producer.send).not.toHaveBeenCalled();
})

it('rejects update if the ticker is reserved', async ()=>{
    const cookie = signin();
    const id = await createTicket(cookie);

    const ticket = await Ticket.findById(id);
    ticket?.set({
        orderId: new mongoose.Types.ObjectId().toHexString()
    })
    ticket?.save();

    await request(app)
        .put(`/api/tickets/${id}`)
        .set("Cookie", cookie)
        .send({ title: "newtitle", price: 30 })
        .expect(400);
})
