
import { ApiError } from "@quickticket/common";

import { ApiResponse } from "../utils/api-response.ts";
import { asyncHandler } from "../utils/async-handler.ts";
import { Ticket } from "../models/ticket.model.ts";
import { TicketCreatedPublisher } from "../events/ticket-created-publisher.ts";
import { TicketUpdatedPublisher } from "../events/ticket-updated-publisher.ts";
import { producer } from "../kafka.ts";

const createNewTicket = asyncHandler(async (req, res) => {
     const { title, price } = req.body;
     const user = req.currentUser;

     const newTicket = await Ticket.create({
          title,
          price,
          userId: user?.id
     });

     newTicket.save();

     await new TicketCreatedPublisher(producer).publish({
          id: newTicket.id,
          title: newTicket.title as string,
          price: newTicket.price as number,
          userId: newTicket.userId as string,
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

     const ticket = await Ticket.findById(id);

     if (!ticket) {
          throw new ApiError(404, "Ticket not found");
     }

     // Only the user who created the ticket may change it
     if (ticket.userId !== req.currentUser?.id) {
          throw new ApiError(403, "You are not allowed to update this ticket");
     }

     ticket.set({ title, price });
     await ticket.save();

     await new TicketUpdatedPublisher(producer).publish({
          id: ticket.id,
          title: ticket.title as string,
          price: ticket.price as number,
          userId: ticket.userId as string,
     });

     return res.status(200).json(new ApiResponse(200, { ticket }, "Ticket updated successfully"));
})


export { createNewTicket, getTicketById, getTickets, updateTicket };