import mongoose from "mongoose";
import { expect, it, vi } from "vitest";
import { OrderStatus } from "@quickticket/common";

import { Order } from "../../../models/order.model.ts";
import { OrderCreatedListener } from "../order-created-listener.ts";

const listener = new OrderCreatedListener({} as any); // fake consumer

const event = () => ({
    id: new mongoose.Types.ObjectId().toHexString(),
    version: 0,
    status: OrderStatus.Created,
    userId: "user-1",
    expiresAt: new Date().toISOString(),
    ticket: { id: new mongoose.Types.ObjectId().toHexString(), price: 20 },
});

// Runs the real BaseListener code with a fake consumer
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

it("saves a copy of the order, with the ticket price", async () => {
    const data = event();

    await listener.onMessage(data);

    const order = await Order.findById(data.id);
    expect(order).toMatchObject({
        userId: "user-1",
        status: OrderStatus.Created,
        price: 20,
        version: 0,
    });
});

it("handles a redelivered event without creating a second order", async () => {
    const data = event();

    await listener.onMessage(data);
    await listener.onMessage(data);

    expect(await Order.countDocuments()).toEqual(1);
});

it("does not overwrite an order that is already newer", async () => {
    const data = event();
    await Order.create({ _id: data.id, userId: "user-1", price: 20, status: OrderStatus.Cancelled, version: 1 });

    await listener.onMessage(data); // a late order.created

    expect(await Order.findById(data.id)).toMatchObject({ status: OrderStatus.Cancelled, version: 1 });
});

it("commits the offset after processing", async () => {
    const { consumer, deliver } = await startListener();

    await deliver(event(), "5");

    expect(consumer.commitOffsets).toHaveBeenCalledWith([
        { topic: "order.created", partition: 0, offset: "6" },
    ]);
});

it("skips and commits a message that is not a valid order.created event", async () => {
    const { consumer, deliver } = await startListener();

    await deliver({ id: "only-an-id" }, "7");

    expect(await Order.countDocuments()).toEqual(0);
    expect(consumer.commitOffsets).toHaveBeenCalledWith([
        { topic: "order.created", partition: 0, offset: "8" },
    ]);
});
