import request from "supertest";
import mongoose from "mongoose";
import Stripe from "stripe";
import { expect, it, vi } from "vitest";
import { OrderStatus } from "@quickticket/common";

import app from "../../app.ts";
import { Order } from "../../models/order.model.ts";
import { Payment } from "../../models/payment.model.ts";
import { stripe } from "../../stripe.ts";
import { producer } from "../../kafka.ts";
import { signin } from "../../test/auth-helper.ts";

const newId = () => new mongoose.Types.ObjectId().toHexString();

// An order in the payments database, owned by `userId`
const buildOrder = (userId: string, status = OrderStatus.Created) =>
    Order.create({ _id: newId(), userId, price: 20, status, version: 0 });

const pay = (cookie: string[], orderId: string) =>
    request(app).post("/api/payments").set("Cookie", cookie).send({ paymentMethodId: "pm_card_visa", orderId });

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

it("charges Stripe with the order's price in the smallest unit, the card, and an idempotency key", async () => {
    const userId = newId();
    const order = await Order.create({ _id: newId(), userId, price: 30.5, status: OrderStatus.Created, version: 0 });

    await pay(signin("me@test.com", userId), order.id).expect(201);

    expect(stripe.paymentIntents.create).toHaveBeenCalledTimes(1);
    const [params, options] = vi.mocked(stripe.paymentIntents.create).mock.calls[0]!;
    expect(params).toMatchObject({ amount: 3050, payment_method: "pm_card_visa", confirm: true });
    expect(options).toEqual({ idempotencyKey: `order-${order.id}-pm_card_visa` });
});

it("does not call Stripe when the order is rejected", async () => {
    await pay(signin(), newId()).expect(404); // unknown order

    expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
});

it("returns Stripe's own message when the card is declined", async () => {
    const userId = newId();
    const order = await buildOrder(userId);
    const declined = new Stripe.errors.StripeCardError({
        type: "card_error",
        message: "Your card was declined.",
        statusCode: 402,
    } as any);
    vi.mocked(stripe.paymentIntents.create).mockRejectedValueOnce(declined);

    const res = await pay(signin("me@test.com", userId), order.id).expect(402);

    expect(res.body.message).toEqual("Your card was declined.");
});

it("returns 400 when the payment needs more action and is not completed", async () => {
    const userId = newId();
    const order = await buildOrder(userId);
    vi.mocked(stripe.paymentIntents.create).mockResolvedValueOnce({
        id: "pi_test",
        status: "requires_action",
    } as any);

    const res = await pay(signin("me@test.com", userId), order.id).expect(400);

    expect(res.body.message).toContain("requires_action");
});

it("saves the payment with the order id and Stripe's id", async () => {
    const userId = newId();
    const order = await buildOrder(userId);
    vi.mocked(stripe.paymentIntents.create).mockResolvedValueOnce({
        id: "pi_123",
        status: "succeeded",
    } as any);

    await pay(signin("me@test.com", userId), order.id).expect(201);

    const payment = await Payment.findOne({ orderId: order.id });
    expect(payment).not.toBeNull();
    expect(payment!.stripeId).toEqual("pi_123");
    expect(payment!.version).toEqual(0);
    expect(await Payment.countDocuments()).toEqual(1);
});

it("saves no payment when the order is rejected", async () => {
    await pay(signin(), newId()).expect(404); // unknown order

    expect(await Payment.countDocuments()).toEqual(0);
});

it("saves no payment when the card is declined or the payment is not completed", async () => {
    const userId = newId();
    const order = await buildOrder(userId);
    const cookie = signin("me@test.com", userId);

    vi.mocked(stripe.paymentIntents.create).mockRejectedValueOnce(
        new Stripe.errors.StripeCardError({
            type: "card_error",
            message: "Your card was declined.",
            statusCode: 402,
        } as any)
    );
    await pay(cookie, order.id).expect(402);

    vi.mocked(stripe.paymentIntents.create).mockResolvedValueOnce({
        id: "pi_123",
        status: "requires_action",
    } as any);
    await pay(cookie, order.id).expect(400);

    expect(await Payment.countDocuments()).toEqual(0);
});

it("publishes a payment.created event with the payment, order and Stripe ids", async () => {
    const userId = newId();
    const order = await buildOrder(userId);
    vi.mocked(stripe.paymentIntents.create).mockResolvedValueOnce({
        id: "pi_123",
        status: "succeeded",
    } as any);

    await pay(signin("me@test.com", userId), order.id).expect(201);

    const payment = await Payment.findOne({ orderId: order.id });

    expect(producer.send).toHaveBeenCalledTimes(1);
    const call = vi.mocked(producer.send).mock.calls[0]![0] as any;
    expect(call.topic).toEqual("payment.created");
    expect(call.messages[0].key).toEqual(payment!.id);
    expect(JSON.parse(call.messages[0].value)).toEqual({
        id: payment!.id,
        orderId: order.id,
        stripeId: "pi_123",
    });
});

it("publishes nothing when the payment is rejected", async () => {
    await pay(signin(), newId()).expect(404); // unknown order

    const userId = newId();
    const order = await buildOrder(userId);
    vi.mocked(stripe.paymentIntents.create).mockResolvedValueOnce({
        id: "pi_123",
        status: "requires_action",
    } as any);
    await pay(signin("me@test.com", userId), order.id).expect(400);

    expect(producer.send).not.toHaveBeenCalled();
});

it("does not charge again when the order already has a payment; it publishes the event again", async () => {
    const userId = newId();
    const order = await buildOrder(userId);
    const cookie = signin("me@test.com", userId);

    await pay(cookie, order.id).expect(201);
    await pay(cookie, order.id).expect(201);

    expect(stripe.paymentIntents.create).toHaveBeenCalledTimes(1);
    expect(await Payment.countDocuments({ orderId: order.id })).toEqual(1);
    expect(producer.send).toHaveBeenCalledTimes(2);
});
