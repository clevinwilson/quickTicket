import { z } from "zod";

/**
 * Params for routes addressing a single ticket. `id` must be a MongoDB
 * ObjectId (24 hex characters), otherwise mongoose throws a CastError.
 */
export const ticketIdParamsSchema = z.object({
    id: z
        .string({ error: "Ticket id is required" })
        .regex(/^[a-f\d]{24}$/i, "Invalid ticket id"),
});

export type TicketIdParams = z.infer<typeof ticketIdParamsSchema>;
