import Stripe from "stripe";
import { ApiError, OrderStatus } from "@quickticket/common";

import { ApiResponse } from "../utils/api-response.ts";
import { asyncHandler } from "../utils/async-handler.ts";
import type { CreatePaymentBody } from "../schemas/new-payment.schema.ts";
import { Order } from "../models/order.model.ts";
import { stripe } from "../stripe.ts";
import { Payment } from "../models/payment.model.ts";
import { PaymentCreatedPublisher } from "../events/publishers/payment-created-publisher.ts";
import { producer } from "../kafka.ts";

const createPayment = asyncHandler(async (req, res) => {
    const { paymentMethodId, orderId } = req.body as CreatePaymentBody;

    const order = await Order.findById(orderId);

    if (!order) {
        throw new ApiError(404, "order not found");
    }

    if (order.userId != req.currentUser?.id) {
        throw new ApiError(401, "Not authorized")
    }

    if (order.status === OrderStatus.Cancelled) {
        throw new ApiError(400, "cannot pay for cancelled order")
    }


    const existing = await Payment.findOne({ orderId });
    if (existing) {
        await new PaymentCreatedPublisher(producer).publish({
            id: existing.id,
            orderId: existing.orderId,
            stripeId: existing.stripeId,
        });
        return res.status(201).json(new ApiResponse(201, { success: true }, "Payment already received"));
    }

    let intent: Stripe.PaymentIntent;
    try {
        intent = await stripe.paymentIntents.create(
            {
                amount: Math.round(order.price * 100),   // Stripe wants the smallest unit: paise or cents
                currency: "inr",                         // or "usd"
                payment_method: paymentMethodId,         // the card, from the browser
                confirm: true,                           // charge now
                automatic_payment_methods: { enabled: true, allow_redirects: "never" },
            },
            { idempotencyKey: `order-${order.id}-${paymentMethodId}` }   // same card + same order = one charge. A new card is a new request, so the key must differ
        );
    } catch (err) {
        if (err instanceof Stripe.errors.StripeError) {
            throw new ApiError(err.statusCode ?? 400, err.message);
        }
        throw err;
    }

    // e.g. "requires_action" (the card needs extra authentication): not paid yet
    if (intent.status !== "succeeded") {
        throw new ApiError(400, `Payment was not completed (${intent.status})`);
    }

    const payment = await Payment.insertOne({
        orderId,
        stripeId: intent.id,
    });

    // Kafka is not part of the database write, so publish only after the payment is saved
    await new PaymentCreatedPublisher(producer).publish({
        id: payment.id,
        orderId: payment.orderId,
        stripeId: payment.stripeId,
    });

    return res.status(201).json(new ApiResponse(201, { success: true }, "Payment received"));
});

export { createPayment };
