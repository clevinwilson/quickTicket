import { z } from "zod";

/**
 * Body for creating a ticket. Both fields arrive as strings.
 * `price` must be a positive decimal string with at most 2 decimal places.
 */
export const createTicketBodySchema = z.object({
    title: z
        .string({ error: "Title is required" })
        .trim()
        .min(1, "Title is required"),
    price: z
        .string({ error: "Price is required" })
        .trim()
        .regex(/^\d+(\.\d{1,2})?$/, "Price must be a valid number with up to 2 decimals")
        .refine((value) => Number(value) > 0, "Price must be greater than 0"),
});

export type CreateTicketBody = z.infer<typeof createTicketBodySchema>;
