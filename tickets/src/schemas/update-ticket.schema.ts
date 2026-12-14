import { createTicketBodySchema, type CreateTicketBody } from "./new-ticket.schema.ts";

/**
 * Body for updating a ticket. PUT replaces the editable fields, so `title` and
 * `price` are both required and follow the same rules as on create.
 */
export const updateTicketBodySchema = createTicketBodySchema;

export type UpdateTicketBody = CreateTicketBody;
