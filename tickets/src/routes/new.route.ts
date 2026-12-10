import express from 'express';
import { createNewTicket, getTicketById } from '../controller/ticket.controller.ts';
import { authMiddleware, requireAuth, validate } from "@quickticket/common";
import { createTicketBodySchema } from '../schemas/new-ticket.schema.ts';


const router = express.Router();


router.route("/").post(authMiddleware, requireAuth, validate({ body: createTicketBodySchema }), createNewTicket);
router.route("/:id").get(getTicketById);


export default router;