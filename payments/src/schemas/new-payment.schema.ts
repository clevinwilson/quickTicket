import { z } from "zod";

/**
 * Body for paying an order: the payment token from the payment provider and
 * the order being paid. `orderId` must be a MongoDB ObjectId (24 hex characters).
 */
export const createPaymentBodySchema = z.object({
    token: z
        .string({ error: "Token is required" })
        .trim()
        .min(1, "Token is required"),
    orderId: z
        .string({ error: "Order id is required" })
        .regex(/^[a-f\d]{24}$/i, "Invalid order id"),
});

export type CreatePaymentBody = z.infer<typeof createPaymentBodySchema>;
