import { z } from "zod";

/**
 * Body for paying an order: the payment method id the browser got from Stripe
 * (looks like pm_...) and the order being paid.
 * `orderId` must be a MongoDB ObjectId (24 hex characters).
 */
export const createPaymentBodySchema = z.object({
    paymentMethodId: z
        .string({ error: "Payment method id is required" })
        .trim()
        .min(1, "Payment method id is required"),
    orderId: z
        .string({ error: "Order id is required" })
        .regex(/^[a-f\d]{24}$/i, "Invalid order id"),
});

export type CreatePaymentBody = z.infer<typeof createPaymentBodySchema>;
