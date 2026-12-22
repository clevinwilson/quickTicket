import { BaseListener, Topics, type TicketUpdatedData } from "@quickticket/common";
import { Ticket } from "../../models/ticket.model.ts";

const DUPLICATE_KEY = 11000;

export class TicketUpdatedListener extends BaseListener<typeof Topics.TicketUpdated> {
    readonly topic = Topics.TicketUpdated;

    async onMessage(data: TicketUpdatedData): Promise<void> {
        const { id, title, price, version } = data;

        try {
            const ticket = await Ticket.findById({ _id: id });

            // Already applied, or older: ack it. Retrying would never help.
            if (ticket && ticket.version >= version) return;

            // Missing ticket or a version gap: throw, so Kafka redelivers it later.
            if (!ticket || ticket.version !== version - 1) {
                throw new Error(`Ticket ${id} is not at version ${version - 1} yet`);
            }

            ticket.set({ title, price, version });
            await ticket.save();
        } catch (err: any) {
            // The ticket exists with an equal or newer version, so the filter did not
            // match and the upsert tried to insert a second document with the same _id.
            // That means this event is stale or a duplicate: nothing to do, ack it.
            if (err?.code !== DUPLICATE_KEY) throw err;
        }
    }
}
