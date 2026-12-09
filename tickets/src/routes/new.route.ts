import express from 'express';
import { CreateNewTicket } from '../controller/new.controller.ts';
import { authMiddleware, requireAuth, validate } from "@quickticket/common";
import { createTicketBodySchema } from '../schemas/new-ticket.schema.ts';


const router = express.Router();


router.route("/").post(authMiddleware, validate({ body: createTicketBodySchema }), CreateNewTicket);


export default router;