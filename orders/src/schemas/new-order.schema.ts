import { z } from "zod";

/**
 * Body for creating an order: the ticket to reserve.
 * `ticketId` must be a MongoDB ObjectId (24 hex characters).
 */
export const createOrderBodySchema = z.object({
    ticketId: z
        .string({ error: "Ticket id is required" })
        .regex(/^[a-f\d]{24}$/i, "Invalid ticket id"),
});

export type CreateOrderBody = z.infer<typeof createOrderBodySchema>;
