import mongoose from "mongoose";
import { expect, it, vi } from "vitest";
import { producer } from "../../../kafka.ts";
import { Ticket } from "../../../models/ticket.model.ts";
import { OrderCancelledListener } from "../order-cancelled-listener.ts";

const listener = new OrderCancelledListener({} as any); // fake consumer

// A ticket that is reserved by an order, and the order.canceled event for that order
const setup = async () => {
    const orderId = new mongoose.Types.ObjectId().toHexString();
    const ticket = await Ticket.create({ title: "concert", price: 20, userId: "u1", orderId });
    const data = { id: orderId, version: 1, ticket: { id: ticket.id } };
    vi.mocked(producer.send).mockClear();
    return { ticket, orderId, data };
};

// Runs the real BaseListener code with a fake consumer
const startListener = async () => {
    const consumer = { subscribe: vi.fn(), run: vi.fn(), commitOffsets: vi.fn() };
    await new OrderCancelledListener(consumer as any).listen();
    const { eachMessage } = consumer.run.mock.calls[0]![0];
    const deliver = (data: unknown, offset = "5") =>
        eachMessage({
            topic: "order.canceled",
            partition: 0,
            message: { offset, value: Buffer.from(JSON.stringify(data)) },
        });
    return { consumer, deliver };
};

it("clears the orderId of the ticket", async () => {
    const { ticket, data } = await setup();

    await listener.onMessage(data);

    const updated = await Ticket.findById(ticket.id);
    expect(updated!.orderId).toBeUndefined();
    expect(updated!.version).toEqual(1); // created at 0, the save bumped it
});

it("publishes a ticket.updated event without an orderId", async () => {
    const { ticket, data } = await setup();

    await listener.onMessage(data);

    expect(producer.send).toHaveBeenCalledTimes(1);
    const call = vi.mocked(producer.send).mock.calls[0]![0] as any;
    expect(call.topic).toEqual("ticket.updated");
    expect(call.messages[0].key).toEqual(ticket.id);

    const event = JSON.parse(call.messages[0].value);
    expect(event.version).toEqual(1);
    expect(event.orderId).toBeUndefined();
});

it("does not free a ticket that is now reserved by another order", async () => {
    const { ticket, data } = await setup();
    const otherOrderId = new mongoose.Types.ObjectId().toHexString();
    await Ticket.updateOne({ _id: ticket.id }, { orderId: otherOrderId });

    await listener.onMessage(data); // the cancel is for the old order

    const unchanged = await Ticket.findById(ticket.id);
    expect(unchanged!.orderId).toEqual(otherOrderId);
    expect(unchanged!.version).toEqual(0); // no save, no bump
});

it("handles a redelivered event without bumping the version again", async () => {
    const { ticket, data } = await setup();

    await listener.onMessage(data);
    await listener.onMessage(data);

    const updated = await Ticket.findById(ticket.id);
    expect(updated!.orderId).toBeUndefined();
    expect(updated!.version).toEqual(1);
});

it("commits the offset after processing", async () => {
    const { data } = await setup();
    const { consumer, deliver } = await startListener();

    await deliver(data, "5");

    expect(consumer.commitOffsets).toHaveBeenCalledWith([
        { topic: "order.canceled", partition: 0, offset: "6" },
    ]);
});

it("does not commit the offset when the ticket is missing", async () => {
    const { data } = await setup();
    data.ticket.id = new mongoose.Types.ObjectId().toHexString(); // a ticket that doesn't exist
    const { consumer, deliver } = await startListener();

    await expect(deliver(data)).rejects.toThrow("Ticket not found");

    expect(consumer.commitOffsets).not.toHaveBeenCalled(); // not acked, so Kafka redelivers it
});
