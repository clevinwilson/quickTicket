import { BaseListener, Topics, type TicketCreatedData } from "@quickticket/common";
import { Ticket } from "../../models/ticket.model.ts";

export class TicketCreatedListener extends BaseListener<typeof Topics.TicketCreated> {
    readonly topic = Topics.TicketCreated;

    async onMessage(data: TicketCreatedData): Promise<void> {
        const { id, title, price, version } = data;

        await Ticket.updateOne(
            { _id: id },
            { $setOnInsert: { title, price, version } },
            { upsert: true }
        );
    }
}
