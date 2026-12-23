import { BaseListener, Topics, OrderStatus, type OrderExpiredData } from "@quickticket/common";

import { Order } from "../../models/order.model.ts";
import { OrderCancelledPublisher } from "../publishers/order-cancelled-publisher.ts";
import { producer } from "../../kafka.ts";


export class OrderExpiredListener extends BaseListener<typeof Topics.OrderExpired> {
    readonly topic = Topics.OrderExpired;

    async onMessage(data: OrderExpiredData): Promise<void> {
        const order = await Order.findById(data.id).populate("ticket");

        // Throw, so the offset is not committed and Kafka delivers the event again
        if (!order) {
            throw new Error("Order not found");
        }

        // Already paid: the order must stay, nothing to cancel. Ack it.
        if (order.status === OrderStatus.Complete) {
            return;
        }

        // A cancelled order is not saved again (a redelivery or a user who cancelled
        if (order.status !== OrderStatus.Cancelled) {
            order.status = OrderStatus.Cancelled;
            await order.save();
        }

        await new OrderCancelledPublisher(producer).publish({
            id: order.id,
            version: order.version,
            ticket: {
                id: (order.ticket as any).id,
            },
        });
    }
}
