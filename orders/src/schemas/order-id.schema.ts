import { z } from "zod";

/**
 * Params for routes addressing a single order. `id` must be a MongoDB
 * ObjectId (24 hex characters), otherwise mongoose throws a CastError.
 */
export const orderIdParamsSchema = z.object({
    id: z
        .string({ error: "Order id is required" })
        .regex(/^[a-f\d]{24}$/i, "Invalid order id"),
});

export type OrderIdParams = z.infer<typeof orderIdParamsSchema>;
