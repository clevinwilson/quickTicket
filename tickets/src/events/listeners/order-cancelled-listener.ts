import { BaseListener, Topics, type OrderCancelledData } from '@quickticket/common';

import { Ticket } from '../../models/ticket.model.ts';
import { TicketUpdatedPublisher } from '../publishers/ticket-updated-publisher.ts';
import { producer } from "../../kafka.ts";


export class OrderCancelledListener extends BaseListener<typeof Topics.OrderCancelled> {
    readonly topic = Topics.OrderCancelled;

    async onMessage(data: OrderCancelledData): Promise<void> {

        const { id: orderId, ticket: ticketDetails } = data;

        const ticket = await Ticket.findById(ticketDetails.id);

        // Throw, so the offset is not committed and Kafka delivers the event again
        if (!ticket) {
            throw new Error("Ticket not found");
        }

        // Free the ticket, but only if THIS order is the one holding it. A redelivery
        // (already freed) or a ticket now reserved by another order is left alone.
        if (ticket.orderId === orderId) {
            ticket.set("orderId", undefined); // removes the field
            await ticket.save();
        }

        // Publish the current state so the orders service's copy stays in step. After
        // a redelivery nothing changed, so the version is the same and it is ignored there.
        await new TicketUpdatedPublisher(producer).publish({
            id: ticket.id,
            title: ticket.title as string,
            price: ticket.price as number,
            userId: ticket.userId as string,
            version: ticket.version,
            orderId: ticket.orderId as string | undefined,
        });
    }
}
