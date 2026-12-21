import express from 'express';
import { authMiddleware, requireAuth, validate } from "@quickticket/common";
import { cancelOrder, createNewOrder, getOrderById, getOrders } from '../controller/order.controller.ts';
import { createOrderBodySchema } from '../schemas/new-order.schema.ts';
import { orderIdParamsSchema } from '../schemas/order-id.schema.ts';


const router = express.Router();

router.route("/").post(authMiddleware, requireAuth, validate({ body: createOrderBodySchema }), createNewOrder);
router.route("/").get(authMiddleware, requireAuth, getOrders);
router.route("/:id").get(authMiddleware, requireAuth, validate({ params: orderIdParamsSchema }), getOrderById);
router.route("/:id/cancel").patch(authMiddleware, requireAuth, validate({ params: orderIdParamsSchema }), cancelOrder);

export default router;
