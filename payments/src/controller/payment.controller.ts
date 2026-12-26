import { ApiResponse } from "../utils/api-response.ts";
import { asyncHandler } from "../utils/async-handler.ts";
import type { CreatePaymentBody } from "../schemas/new-payment.schema.ts";
import { Order } from "../models/order.model.ts";
import { ApiError, OrderStatus } from "@quickticket/common";

// POST /api/payments - for now it only logs the body. Charging the order comes next.
const createPayment = asyncHandler(async (req, res) => {
    const { token, orderId } = req.body as CreatePaymentBody;

    const order = await Order.findById(orderId);

    if(!order){
        throw new ApiError(404,"order not found");
    }

    if(order.userId != req.currentUser?.id){
        throw new ApiError(401, "Not authorized")
    }

    if(order.status === OrderStatus.Cancelled){
        throw new ApiError(400, "cannot pay forr cancelled order")
    }

    

    return res.status(201).json(new ApiResponse(201, { success: true }, "Payment received"));
});

export { createPayment };
