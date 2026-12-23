import { BaseListener, Topics, type OrderCreatedData } from '@quickticket/common';

import { Ticket } from '../../models/ticket.model.ts';
import { TicketUpdatedPublisher } from '../publishers/ticket-updated-publisher.ts';
import { producer } from "../../kafka.ts";


export class OrderCreatedListener extends BaseListener<typeof Topics.OrderCreated> {
    readonly topic = Topics.OrderCreated;

    async onMessage(data: OrderCreatedData): Promise<void> {

        const { id: orderId, ticket: ticketDetails } = data;

        const ticket = await Ticket.findById(ticketDetails.id);

        // Throw, so the offset is not committed and Kafka delivers the event again
        if (!ticket) {
            throw new Error("Ticket not found");
        }

        // Reserve the ticket. save() bumps the version (a redelivery changes nothing,
        // so it does not bump again).
        ticket.set({ orderId });
        await ticket.save();

        // Every save of a ticket must be published, or the orders service's copy
        // falls a version behind and rejects the next update.
        await new TicketUpdatedPublisher(producer).publish({
            id: ticket.id,
            title: ticket.title as string,
            price: ticket.price as number,
            userId: ticket.userId as string,
            version: ticket.version,
            orderId: ticket.orderId as string,
        });
    }
}
