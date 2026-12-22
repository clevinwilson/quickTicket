import { BaseListener, Topics, type TicketUpdatedData } from "@quickticket/common";
import { Ticket } from "../../models/ticket.model.ts";

export class TicketUpdatedListener extends BaseListener<typeof Topics.TicketUpdated> {
    readonly topic = Topics.TicketUpdated;

    async onMessage(data: TicketUpdatedData): Promise<void> {
        await Ticket.updateOne(
            { _id: data.id },
            { $set: { title: data.title, price: data.price } },
            { upsert: true }
        );
    }
}