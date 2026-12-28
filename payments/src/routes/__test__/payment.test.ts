import request from "supertest";
import mongoose from "mongoose";
import { expect, it } from "vitest";

import app from "../../app.ts";
import { signin } from "../../test/auth-helper.ts";

const orderId = () => new mongoose.Types.ObjectId().toHexString();

it("returns 404 for a route that does not exist", async () => {
    await request(app).get("/api/payments/does-not-exist").expect(404);
});

it("has a POST route on /api/payments", async () => {
    const res = await request(app).post("/api/payments").send({});

    expect(res.status).not.toEqual(404);
});

it("returns 401 if the user is not signed in", async () => {
    await request(app)
        .post("/api/payments")
        .send({ paymentMethodId: "pm_card_visa", orderId: orderId() })
        .expect(401);
});

it("returns 400 for an invalid payment method or order id", async () => {
    const cookie = signin();

    for (const body of [
        {},
        { paymentMethodId: "pm_card_visa" },
        { orderId: orderId() },
        { paymentMethodId: "   ", orderId: orderId() },
        { paymentMethodId: "pm_card_visa", orderId: "not-an-id" },
        { paymentMethodId: 123, orderId: orderId() },
    ]) {
        await request(app).post("/api/payments").set("Cookie", cookie).send(body).expect(400);
    }
});
