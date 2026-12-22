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

it("ignores a stale update (v1 arriving after v2)", async () => {
    const id = newId();
    await created.onMessage(event(id, 0));
    await updated.onMessage(event(id, 2, 70));
    await updated.onMessage(event(id, 1, 50)); // late, must not overwrite v2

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

it("keeps the update when it arrives before the created event", async () => {
    const id = newId();
    await updated.onMessage(event(id, 2, 70));
    await created.onMessage(event(id, 0)); // late create must not overwrite v2

    expect(await Ticket.countDocuments()).toEqual(1);
    expect(await Ticket.findById(id)).toMatchObject({ price: 70, version: 2 });
});
