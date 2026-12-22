import mongoose from "mongoose";
import { expect, it } from "vitest";

import { Ticket } from "../../../models/ticket.model.ts";
import { TicketCreatedListener } from "../ticket-created-listener.ts";
import { TicketUpdatedListener } from "../ticket-updated-listener.ts";

// onMessage does not touch the consumer, so a fake one is enough
const created = new TicketCreatedListener({} as any);
const updated = new TicketUpdatedListener({} as any);

const event = (id: string, version: number, price = 20) => ({
    id,
    title: "concert",
    price,
    userId: "user-1",
    version,
});

const newId = () => new mongoose.Types.ObjectId().toHexString();

it("saves a ticket from a created event, with its version", async () => {
    const id = newId();
    await created.onMessage(event(id, 0));

    const ticket = await Ticket.findById(id);
    expect(ticket).toMatchObject({ title: "concert", price: 20, version: 0 });
});

it("handles a redelivered created event without creating a second ticket", async () => {
    const id = newId();
    await created.onMessage(event(id, 0));
    await created.onMessage(event(id, 0));

    expect(await Ticket.countDocuments()).toEqual(1);
});

it("applies a newer update", async () => {
    const id = newId();
    await created.onMessage(event(id, 0));
    await updated.onMessage(event(id, 1, 50));

    expect(await Ticket.findById(id)).toMatchObject({ price: 50, version: 1 });
});

it("acks a stale update (v1 arriving after v2 was applied) without changing the ticket", async () => {
    const id = newId();
    await created.onMessage(event(id, 0));
    await updated.onMessage(event(id, 1, 50));
    await updated.onMessage(event(id, 2, 70));

    await expect(updated.onMessage(event(id, 1, 50))).resolves.toBeUndefined();

    expect(await Ticket.findById(id)).toMatchObject({ price: 70, version: 2 });
});

it("rejects a version gap (v2 before v1) so Kafka redelivers it, then applies it in order", async () => {
    const id = newId();
    await created.onMessage(event(id, 0));

    await expect(updated.onMessage(event(id, 2, 70))).rejects.toThrow();
    expect(await Ticket.findById(id)).toMatchObject({ version: 0 }); // untouched

    await updated.onMessage(event(id, 1, 50)); // v1 arrives
    await updated.onMessage(event(id, 2, 70)); // the redelivered v2 now works

    expect(await Ticket.findById(id)).toMatchObject({ price: 70, version: 2 });
});

it("ignores a duplicate update", async () => {
    const id = newId();
    await created.onMessage(event(id, 0));
    await updated.onMessage(event(id, 1, 50));
    await updated.onMessage(event(id, 1, 50));

    expect(await Ticket.countDocuments()).toEqual(1);
    expect(await Ticket.findById(id)).toMatchObject({ price: 50, version: 1 });
});

it("rejects an update that arrives before the created event, then applies it", async () => {
    const id = newId();

    await expect(updated.onMessage(event(id, 1, 50))).rejects.toThrow();
    expect(await Ticket.countDocuments()).toEqual(0); // nothing was invented

    await created.onMessage(event(id, 0));
    await updated.onMessage(event(id, 1, 50)); // the redelivered update

    expect(await Ticket.findById(id)).toMatchObject({ price: 50, version: 1 });
});
