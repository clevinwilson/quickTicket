import express from "express";
import { authMiddleware, requireAuth, validate } from "@quickticket/common";

import { createPayment } from "../controller/payment.controller.ts";
import { createPaymentBodySchema } from "../schemas/new-payment.schema.ts";

const router = express.Router();

router.route("/").post(authMiddleware, requireAuth, validate({ body: createPaymentBodySchema }), createPayment);

export default router;
