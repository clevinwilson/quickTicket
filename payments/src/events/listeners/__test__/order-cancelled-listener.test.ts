import mongoose from "mongoose";
import { expect, it, vi } from "vitest";
import { OrderStatus } from "@quickticket/common";

import { Order } from "../../../models/order.model.ts";
import { OrderCancelledListener } from "../order-cancelled-listener.ts";

const listener = new OrderCancelledListener({} as any); // fake consumer

// An order the payments service already knows (version 0), and the cancel event that follows it
const setup = async () => {
    const order = await Order.create({
        _id: new mongoose.Types.ObjectId().toHexString(),
        userId: "user-1",
        price: 20,
        status: OrderStatus.Created,
        version: 0,
    });
    const data = {
        id: order.id,
        version: 1,
        ticket: { id: new mongoose.Types.ObjectId().toHexString() },
    };
    return { order, data };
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

it("sets the status of the order to cancelled", async () => {
    const { order, data } = await setup();

    await listener.onMessage(data);

    const updated = await Order.findById(order.id);
    expect(updated!.status).toEqual(OrderStatus.Cancelled);
});

it("copies the version of the event onto the order", async () => {
    const { order, data } = await setup();

    await listener.onMessage(data);

    const updated = await Order.findById(order.id);
    expect(updated!.version).toEqual(1);
});

it("rejects an event that skips a version, leaving the order untouched", async () => {
    const { order, data } = await setup();

    await expect(listener.onMessage({ ...data, version: 2 })).rejects.toThrow();

    const unchanged = await Order.findById(order.id);
    expect(unchanged).toMatchObject({ status: OrderStatus.Created, version: 0 });
});

it("acks an event that was already applied, without changing the order", async () => {
    const { order, data } = await setup();
    await listener.onMessage(data);

    // the same event again (a redelivery): must finish normally, not retry forever
    await expect(listener.onMessage(data)).resolves.toBeUndefined();

    const updated = await Order.findById(order.id);
    expect(updated).toMatchObject({ status: OrderStatus.Cancelled, version: 1 });
});

it("commits the offset after processing", async () => {
    const { data } = await setup();
    const { consumer, deliver } = await startListener();

    await deliver(data, "5");

    expect(consumer.commitOffsets).toHaveBeenCalledWith([
        { topic: "order.canceled", partition: 0, offset: "6" },
    ]);
});

it("does not commit the offset when the order is missing", async () => {
    const { data } = await setup();
    const { consumer, deliver } = await startListener();

    await expect(
        deliver({ ...data, id: new mongoose.Types.ObjectId().toHexString() })
    ).rejects.toThrow();

    expect(consumer.commitOffsets).not.toHaveBeenCalled(); // not acked, so Kafka redelivers it
});
