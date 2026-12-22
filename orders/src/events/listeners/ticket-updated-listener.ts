import { BaseListener, Topics, type TicketUpdatedData } from "@quickticket/common";
import { Ticket } from "../../models/ticket.model.ts";

const DUPLICATE_KEY = 11000;

export class TicketUpdatedListener extends BaseListener<typeof Topics.TicketUpdated> {
    readonly topic = Topics.TicketUpdated;

    async onMessage(data: TicketUpdatedData): Promise<void> {
        const { id, title, price, version } = data;

        try {
            await Ticket.updateOne(
                { _id: id, version: { $lt: version } },
                { $set: { title, price, version } },
                { upsert: true } // the update may arrive before the create
            );
        } catch (err: any) {
            // The ticket exists with an equal or newer version, so the filter did not
            // match and the upsert tried to insert a second document with the same _id.
            // That means this event is stale or a duplicate: nothing to do, ack it.
            if (err?.code !== DUPLICATE_KEY) throw err;
        }
    }
}
