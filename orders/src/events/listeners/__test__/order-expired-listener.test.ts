import mongoose from "mongoose";
import { expect, it, vi } from "vitest";
import { OrderStatus } from "@quickticket/common";

import { producer } from "../../../kafka.ts";
import { Order } from "../../../models/order.model.ts";
import { buildTicket } from "../../../test/ticket-helper.ts";
import { OrderExpiredListener } from "../order-expired-listener.ts";

const listener = new OrderExpiredListener({} as any); // fake consumer

const setup = async (status = OrderStatus.Created) => {
    const ticket = await buildTicket();
    const order = await Order.create({
        userId: "user-1",
        status,
        expiresAt: new Date(),
        ticket: ticket.id,
    });
    vi.mocked(producer.send).mockClear();
    return { ticket, order, data: { id: order.id } };
};

// Runs the real BaseListener code with a fake consumer
const startListener = async () => {
    const consumer = { subscribe: vi.fn(), run: vi.fn(), commitOffsets: vi.fn() };
    await new OrderExpiredListener(consumer as any).listen();
    const { eachMessage } = consumer.run.mock.calls[0]![0];
    const deliver = (data: unknown, offset = "5") =>
        eachMessage({
            topic: "order.expired",
            partition: 0,
            message: { offset, value: Buffer.from(JSON.stringify(data)) },
        });
    return { consumer, deliver };
};

it("cancels the order", async () => {
    const { order, data } = await setup();

    await listener.onMessage(data);

    const updated = await Order.findById(order.id);
    expect(updated!.status).toEqual(OrderStatus.Cancelled);
});

it("publishes an order.canceled event with the order version and ticket id", async () => {
    const { order, ticket, data } = await setup();

    await listener.onMessage(data);

    expect(producer.send).toHaveBeenCalledTimes(1);
    const call = vi.mocked(producer.send).mock.calls[0]![0] as any;
    expect(call.topic).toEqual("order.canceled");
    expect(call.messages[0].key).toEqual(order.id);
    expect(JSON.parse(call.messages[0].value)).toEqual({
        id: order.id,
        version: 1, // created at 0, the cancel save bumped it
        ticket: { id: ticket.id },
    });
});

it("does not cancel an order that is already paid", async () => {
    const { order, data } = await setup(OrderStatus.Complete);

    await listener.onMessage(data);

    const unchanged = await Order.findById(order.id);
    expect(unchanged!.status).toEqual(OrderStatus.Complete);
    expect(producer.send).not.toHaveBeenCalled();
});

it("handles a redelivered event without bumping the version again", async () => {
    const { order, data } = await setup();

    await listener.onMessage(data);
    await listener.onMessage(data);

    const updated = await Order.findById(order.id);
    expect(updated!.status).toEqual(OrderStatus.Cancelled);
    expect(updated!.version).toEqual(1);
});

it("commits the offset after processing", async () => {
    const { data } = await setup();
    const { consumer, deliver } = await startListener();

    await deliver(data, "5");

    expect(consumer.commitOffsets).toHaveBeenCalledWith([
        { topic: "order.expired", partition: 0, offset: "6" },
    ]);
});

it("does not commit the offset when the order is missing", async () => {
    await setup();
    const { consumer, deliver } = await startListener();

    await expect(
        deliver({ id: new mongoose.Types.ObjectId().toHexString() })
    ).rejects.toThrow("Order not found");

    expect(consumer.commitOffsets).not.toHaveBeenCalled(); // not acked, so Kafka redelivers it
});
