
import { ApiResponse } from "../utils/api-response.ts";
import { asyncHandler } from "../utils/async-handler.ts";
import { Ticket } from "../models/ticket.model.ts";

const createNewTicket = asyncHandler(async (req, res) => {
     const { title, price } = req.body;
     const user = req.currentUser;

     const newTicket = await Ticket.create({
          title,
          price,
          userId: user?.id
     });

     newTicket.save();


     return res.status(201).json(new ApiResponse(201, { ticket: newTicket }, "Ticket created successfully"));
});

const getTicketById = asyncHandler(async (req, res) => {
     const { id } = req.params;
     const ticket = await Ticket.findById(id);

     if(!ticket) {
          return res.status(404).json(new ApiResponse(404, null, "Ticket not found"));
     }

     return res.status(200).json(new ApiResponse(200, { ticket }, "Ticket found successfully"));
})


export { createNewTicket, getTicketById };