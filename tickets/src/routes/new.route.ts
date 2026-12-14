import express from 'express';
import { createNewTicket, getTicketById, getTickets, updateTicket } from '../controller/ticket.controller.ts';
import { authMiddleware, requireAuth, validate } from "@quickticket/common";
import { createTicketBodySchema } from '../schemas/new-ticket.schema.ts';
import { updateTicketBodySchema } from '../schemas/update-ticket.schema.ts';
import { ticketIdParamsSchema } from '../schemas/ticket-id.schema.ts';


const router = express.Router();


router.route("/").post(authMiddleware, requireAuth, validate({ body: createTicketBodySchema }), createNewTicket);
router.route("/:id").get(authMiddleware, requireAuth, validate({ params: ticketIdParamsSchema }), getTicketById);
router.route('/').get(authMiddleware, requireAuth, getTickets);
router.route("/:id").put(authMiddleware, requireAuth, validate({ params: ticketIdParamsSchema, body: updateTicketBodySchema }), updateTicket);

export default router;