import mongoose from "mongoose";
import { expect, it } from "vitest";

import { Order, OrderStatus } from "../order.model.ts";

it("saves an order under the id it has in the orders service", async () => {
    const id = new mongoose.Types.ObjectId().toHexString();

    await Order.create({ _id: id, userId: "user-1", price: 20 });

    const order = await Order.findById(id);
    expect(order).toMatchObject({ userId: "user-1", price: 20, status: OrderStatus.Created, version: 0 });
});

it("stores the version it is given and does not manage it itself", async () => {
    const order = await Order.create({ userId: "user-1", price: 20, version: 3 });

    order.set({ price: 25 });
    await order.save();

    expect((await Order.findById(order.id))!.version).toEqual(3);
});

it("rejects an order without a user or a price", async () => {
    await expect(Order.create({ price: 20 })).rejects.toThrow();
    await expect(Order.create({ userId: "user-1" })).rejects.toThrow();
});

it("rejects an unknown status", async () => {
    await expect(
        Order.create({ userId: "user-1", price: 20, status: "paid-ish" as any })
    ).rejects.toThrow();
});

it("exposes id instead of _id in JSON", async () => {
    const order = await Order.create({ userId: "user-1", price: 20 });

    const json = order.toJSON() as Record<string, unknown>;
    expect(json.id).toBeDefined();
    expect(json._id).toBeUndefined();
});
