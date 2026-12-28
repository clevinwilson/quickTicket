import mongoose from "mongoose";
import { expect, it, vi } from "vitest";
import { OrderStatus } from "@quickticket/common";

import { producer } from "../../../kafka.ts";
import { Order } from "../../../models/order.model.ts";
import { buildTicket } from "../../../test/ticket-helper.ts";
import { PaymentCreatedListener } from "../payment-created-listener.ts";

const listener = new PaymentCreatedListener({} as any); // fake consumer

const setup = async (status = OrderStatus.Created) => {
    const ticket = await buildTicket();
    const order = await Order.create({
        userId: "user-1",
        status,
        expiresAt: new Date(),
        ticket: ticket.id,
    });
    const data = {
        id: new mongoose.Types.ObjectId().toHexString(),
        orderId: order.id,
        stripeId: "pi_123",
    };
    vi.mocked(producer.send).mockClear();
    return { order, data };
};

// Runs the real BaseListener code with a fake consumer
const startListener = async () => {
    const consumer = { subscribe: vi.fn(), run: vi.fn(), commitOffsets: vi.fn() };
    await new PaymentCreatedListener(consumer as any).listen();
    const { eachMessage } = consumer.run.mock.calls[0]![0];
    const deliver = (data: unknown, offset = "5") =>
        eachMessage({
            topic: "payment.created",
            partition: 0,
            message: { offset, value: Buffer.from(JSON.stringify(data)) },
        });
    return { consumer, deliver };
};

it("sets the status of the order to complete", async () => {
    const { order, data } = await setup();

    await listener.onMessage(data);

    expect((await Order.findById(order.id))!.status).toEqual(OrderStatus.Complete);
});

it("handles a redelivered event without saving the order again", async () => {
    const { order, data } = await setup();

    await listener.onMessage(data);
    await listener.onMessage(data);

    const updated = await Order.findById(order.id);
    expect(updated!.status).toEqual(OrderStatus.Complete);
    expect(updated!.version).toEqual(1); // one save, not two
});

it("does not bring a cancelled order back to life", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { order, data } = await setup(OrderStatus.Cancelled);

    await expect(listener.onMessage(data)).resolves.toBeUndefined();

    expect((await Order.findById(order.id))!.status).toEqual(OrderStatus.Cancelled);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("refund needed"));
    warn.mockRestore();
});

it("commits the offset after processing", async () => {
    const { data } = await setup();
    const { consumer, deliver } = await startListener();

    await deliver(data, "5");

    expect(consumer.commitOffsets).toHaveBeenCalledWith([
        { topic: "payment.created", partition: 0, offset: "6" },
    ]);
});

it("does not commit the offset when the order is missing", async () => {
    const { data } = await setup();
    const { consumer, deliver } = await startListener();

    await expect(
        deliver({ ...data, orderId: new mongoose.Types.ObjectId().toHexString() })
    ).rejects.toThrow("Order not found");

    expect(consumer.commitOffsets).not.toHaveBeenCalled(); // not acked, so Kafka redelivers it
});

it("subscribes to the payment.created topic", async () => {
    const { consumer } = await startListener();

    expect(consumer.subscribe).toHaveBeenCalledWith({ topics: ["payment.created"] });
});

it("skips and commits a message that is not a valid payment.created event", async () => {
    const { order } = await setup();
    const { consumer, deliver } = await startListener();

    // missing stripeId and orderId: retrying bad data never helps, so it is skipped
    await deliver({ id: "only-an-id" }, "7");

    expect((await Order.findById(order.id))!.status).toEqual(OrderStatus.Created); // untouched
    expect(consumer.commitOffsets).toHaveBeenCalledWith([
        { topic: "payment.created", partition: 0, offset: "8" },
    ]);
});

it("completes the order when the event arrives through the listener", async () => {
    const { order, data } = await setup();
    const { consumer, deliver } = await startListener();

    await deliver(data, "5"); // the full path: parse, validate, onMessage, commit

    expect((await Order.findById(order.id))!.status).toEqual(OrderStatus.Complete);
    expect(consumer.commitOffsets).toHaveBeenCalledTimes(1);
});

it("publishes nothing when it completes an order", async () => {
    const { data } = await setup();

    await listener.onMessage(data);

    expect(producer.send).not.toHaveBeenCalled();
});
