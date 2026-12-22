import mongoose from "mongoose";
import { ApiError } from "@quickticket/common";

import { ApiResponse } from "../utils/api-response.ts";
import { asyncHandler } from "../utils/async-handler.ts";
import { Order, OrderStatus } from "../models/order.model.ts";
import { Ticket, type TicketDoc } from "../models/ticket.model.ts";
import { OrderCreatedPublisher } from "../events/publishers/order-created-publisher.ts";
import { OrderCancelledPublisher } from "../events/publishers/order-cancelled-publisher.ts";
import { producer } from "../kafka.ts";

// How long a user has to pay before the ticket is released again
const EXPIRATION_WINDOW_SECONDS = 15 * 60;

const createNewOrder = asyncHandler(async (req, res) => {
     const { ticketId } = req.body;

     // The ticket the user is trying to order must exist in our ticket collection
     const ticket = await Ticket.findById(ticketId);
     if (!ticket) {
          throw new ApiError(404, "Ticket not found");
     }

     // A ticket is reserved if any order for it is still active (not cancelled)
     if (await Order.isReserved(ticket.id)) {
          throw new ApiError(400, "Ticket is already reserved");
     }

     const expiresAt = new Date();
     expiresAt.setSeconds(expiresAt.getSeconds() + EXPIRATION_WINDOW_SECONDS);

     const order = await Order.create({
          userId: req.currentUser?.id,
          status: OrderStatus.Created,
          expiresAt,
          ticket: ticket.id,
     });

     await order.populate("ticket");

     await new OrderCreatedPublisher(producer).publish({
          id: order.id,
          status: order.status as OrderStatus,
          userId: order.userId,
          expiresAt: expiresAt.toISOString(),
          version: order.version,
          ticket: {
               id: ticket.id,
               price: ticket.price,
          },
     });

     return res.status(201).json(new ApiResponse(201, { order }, "Order created successfully"));
});

const getOrders = asyncHandler(async (req, res) => {
     // Only the signed-in user's own orders
     const orders = await Order.find({ userId: req.currentUser?.id }).populate("ticket");

     return res.status(200).json(new ApiResponse(200, { orders }, "Orders fetched successfully"));
});

const getOrderById = asyncHandler(async (req, res) => {
     const { id } = req.params;
     const order = await Order.findById(id).populate("ticket");

     if (!order) {
          throw new ApiError(404, "Order not found");
     }

     // Only the user who made the order may see it
     if (order.userId !== req.currentUser?.id) {
          throw new ApiError(403, "You are not allowed to view this order");
     }

     return res.status(200).json(new ApiResponse(200, { order }, "Order found successfully"));
});

// PATCH /api/orders/:id/cancel - nothing is deleted: the order is kept with
// status cancelled, so the history stays and the ticket is free to order again
const cancelOrder = asyncHandler(async (req, res) => {
     const { id } = req.params;
     // <{ ticket: TicketDoc }> tells TypeScript the ticket is the populated document, not an id
     const order = await Order.findById(id).populate<{ ticket: TicketDoc }>("ticket");

     if (!order) {
          throw new ApiError(404, "Order not found");
     }

     if (order.userId !== req.currentUser?.id) {
          throw new ApiError(403, "You are not allowed to cancel this order");
     }

     // A paid order can't be cancelled here: that would free a ticket someone paid for
     if (order.status === OrderStatus.Complete) {
          throw new ApiError(400, "A completed order cannot be cancelled");
     }

     // Cancelling twice is harmless: an already cancelled order just stays cancelled
     if (order.status !== OrderStatus.Cancelled) {
          order.status = OrderStatus.Cancelled;
          try {
               await order.save();
          } catch (err) {
               // The order was changed by someone else between our read and write
               if (err instanceof mongoose.Error.VersionError) {
                    throw new ApiError(409, "Order was changed by someone else, please retry");
               }
               throw err;
          }

          // Only when it really changed, so cancelling twice sends one event
          await new OrderCancelledPublisher(producer).publish({
               id: order.id,
               version: order.version,
               ticket: {
                    id: order.ticket.id,
               },
          });
     }

     return res.status(200).json(new ApiResponse(200, { order }, "Order cancelled successfully"));
});

export { createNewOrder, getOrders, getOrderById, cancelOrder };
