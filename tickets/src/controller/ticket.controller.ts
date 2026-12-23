
import mongoose from "mongoose";
import { ApiError } from "@quickticket/common";

import { ApiResponse } from "../utils/api-response.ts";
import { asyncHandler } from "../utils/async-handler.ts";
import { Ticket, type TicketDoc } from "../models/ticket.model.ts";
import { TicketCreatedPublisher } from "../events/publishers/ticket-created-publisher.ts";
import { TicketUpdatedPublisher } from "../events/publishers/ticket-updated-publisher.ts";
import { producer } from "../kafka.ts";

const createNewTicket = asyncHandler(async (req, res) => {
     const { title, price } = req.body;
     const user = req.currentUser;

     const session = await mongoose.startSession();
     let newTicket!: TicketDoc;

     try {
          await session.withTransaction(async () => {
               // create() only accepts options in the array form, and returns an array
               const [created] = await Ticket.create(
                    [{ title, price, userId: user?.id }],
                    { session }
               );
               newTicket = created!; // one document in, one document out
          });
     } finally {
          await session.endSession();
     }

     // Kafka is not part of the transaction, so publish only after the commit
     await new TicketCreatedPublisher(producer).publish({
          id: newTicket.id,
          title: newTicket.title as string,
          price: newTicket.price as number,
          userId: newTicket.userId as string,
          version: newTicket.version,
     });


     return res.status(201).json(new ApiResponse(201, { ticket: newTicket }, "Ticket created successfully"));
});

const getTicketById = asyncHandler(async (req, res) => {
     const { id } = req.params;
     const ticket = await Ticket.findById(id);

     if (!ticket) {
          return res.status(404).json(new ApiResponse(404, null, "Ticket not found"));
     }

     return res.status(200).json(new ApiResponse(200, { ticket }, "Ticket found successfully"));
})

const getTickets = asyncHandler(async (req, res) => {
     const tickets = await Ticket.find({});

     return res.status(200).json(new ApiResponse(200, { tickets }, "tickets feached successfully"))
})


const updateTicket = asyncHandler(async (req, res) => {
     const { id } = req.params;
     const { title, price } = req.body;

     const session = await mongoose.startSession();
     let ticket!: TicketDoc;

     try {
          // Reading and writing in one transaction: nobody can change the ticket in between.
          // A throw (404/403 here) aborts the transaction and reaches the error handler.
          await session.withTransaction(async () => {
               const found = await Ticket.findById(id).session(session);

               if (!found) {
                    throw new ApiError(404, "Ticket not found");
               }

               // A reserved ticket (an order is in progress) can't be edited
               if (found.orderId) {
                    throw new ApiError(400, "Ticket is reserved and cannot be edited");
               }

               // Only the user who created the ticket may change it
               if (found.userId !== req.currentUser?.id) {
                    throw new ApiError(403, "You are not allowed to update this ticket");
               }

               found.set({ title, price });
               await found.save({ session });
               ticket = found;
          });
     } catch (err) {
          // Someone saved a newer version of this ticket between our read and write
          if (err instanceof mongoose.Error.VersionError) {
               throw new ApiError(409, "Ticket was changed by someone else, please retry");
          }
          throw err;
     } finally {
          await session.endSession();
     }

     await new TicketUpdatedPublisher(producer).publish({
          id: ticket.id,
          title: ticket.title as string,
          price: ticket.price as number,
          userId: ticket.userId as string,
          version: ticket.version,
     });

     return res.status(200).json(new ApiResponse(200, { ticket }, "Ticket updated successfully"));
})


export { createNewTicket, getTicketById, getTickets, updateTicket };