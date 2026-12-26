import request from "supertest";
import mongoose from "mongoose";
import { expect, it } from "vitest";
import { OrderStatus } from "@quickticket/common";

import app from "../../app.ts";
import { Order } from "../../models/order.model.ts";
import { signin } from "../../test/auth-helper.ts";

const newId = () => new mongoose.Types.ObjectId().toHexString();

// An order in the payments database, owned by `userId`
const buildOrder = (userId: string, status = OrderStatus.Created) =>
    Order.create({ _id: newId(), userId, price: 20, status, version: 0 });

const pay = (cookie: string[], orderId: string) =>
    request(app).post("/api/payments").set("Cookie", cookie).send({ token: "tok_visa", orderId });

it("returns 404 when paying for an order that does not exist", async () => {
    await pay(signin(), newId()).expect(404);
});

it("returns 401 when paying for an order that belongs to another user", async () => {
    const order = await buildOrder(newId()); // some other user's order

    await pay(signin("me@test.com", newId()), order.id).expect(401);
});

it("returns 400 when paying for a cancelled order", async () => {
    const userId = newId();
    const order = await buildOrder(userId, OrderStatus.Cancelled);

    await pay(signin("me@test.com", userId), order.id).expect(400);
});

it("accepts a payment for the user's own, active order", async () => {
    const userId = newId();
    const order = await buildOrder(userId);

    await pay(signin("me@test.com", userId), order.id).expect(201);
});
