import { z } from "zod";

/**
 * Body for creating a ticket.
 * `price` must be a positive number with at most 2 decimal places.
 */
export const createTicketBodySchema = z.object({
    title: z
        .string({ error: "Title is required" })
        .trim()
        .min(1, "Title is required"),
    price: z
        .number({ error: "Price must be a number" })
        .positive("Price must be greater than 0")
        .multipleOf(0.01, "Price can have up to 2 decimals"),
});

export type CreateTicketBody = z.infer<typeof createTicketBodySchema>;
