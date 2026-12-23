import mongoose from "mongoose";
import { expect, it, vi } from "vitest";
import { OrderStatus } from "@quickticket/common";
import { producer } from "../../../kafka.ts";
import { Ticket } from "../../../models/ticket.model.ts";
import { OrderCreatedListener } from "../order-created-listeners.ts";

const listener = new OrderCreatedListener({} as any); // fake consumer

const setup = async () => {
    const ticket = await Ticket.create({ title: "concert", price: 20, userId: "u1" });
    const orderId = new mongoose.Types.ObjectId().toHexString();
    const data = {
        id: orderId,
        version: 0,
        status: OrderStatus.Created,
        userId: "u2",
        expiresAt: new Date().toISOString(),
        ticket: { id: ticket.id, price: ticket.price },
    } as any;
    vi.mocked(producer.send).mockClear();
    return { ticket, orderId, data };
};

// Runs the real BaseListener code with a fake consumer and returns what we need to drive it
const startListener = async () => {
    const consumer = { subscribe: vi.fn(), run: vi.fn(), commitOffsets: vi.fn() };
    await new OrderCreatedListener(consumer as any).listen();
    const { eachMessage } = consumer.run.mock.calls[0]![0];
    const deliver = (data: unknown, offset = "5") =>
        eachMessage({
            topic: "order.created",
            partition: 0,
            message: { offset, value: Buffer.from(JSON.stringify(data)) },
        });
    return { consumer, deliver };
};

it("sets the orderId of the ticket", async () => {
    const { ticket, orderId, data } = await setup();

    await listener.onMessage(data);

    const updated = await Ticket.findById(ticket.id);
    expect(updated!.orderId).toEqual(orderId);
});

it("commits the offset after processing", async () => {
    const { data } = await setup();
    const { consumer, deliver } = await startListener();

    await deliver(data, "5");

    // offset 5 is processed, so the next one to read is 6
    expect(consumer.commitOffsets).toHaveBeenCalledWith([
        { topic: "order.created", partition: 0, offset: "6" },
    ]);
});

it("does not commit the offset when the ticket is missing", async () => {
    const { data } = await setup();
    data.ticket.id = new mongoose.Types.ObjectId().toHexString(); // a ticket that doesn't exist
    const { consumer, deliver } = await startListener();

    await expect(deliver(data)).rejects.toThrow("Ticket not found");

    expect(consumer.commitOffsets).not.toHaveBeenCalled(); // not acked, so Kafka redelivers it
});
