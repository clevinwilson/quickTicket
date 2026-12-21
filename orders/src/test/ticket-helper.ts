import { Ticket } from "../models/ticket.model.ts";

/**
 * Saves a ticket straight into the orders database. In production the ticket
 * collection is filled from ticket events, so tests create tickets directly.
 */
export const buildTicket = (title = "concert", price = 20) => {
    return Ticket.create({ title, price });
};
