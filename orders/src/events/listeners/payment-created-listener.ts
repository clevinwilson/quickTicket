import { BaseListener, Topics, OrderStatus, type PaymentCreatedData } from "@quickticket/common";

import { Order } from "../../models/order.model.ts";

// The payments service charged the order: mark it as paid (complete).
export class PaymentCreatedListener extends BaseListener<typeof Topics.PaymentCreated> {
    readonly topic = Topics.PaymentCreated;

    async onMessage(data: PaymentCreatedData): Promise<void> {
        const order = await Order.findById(data.orderId);

        // Throw, so the offset is not committed and Kafka delivers the event again
        if (!order) {
            throw new Error("Order not found");
        }

        // Already paid (a redelivery): nothing to do, ack it.
        if (order.status === OrderStatus.Complete) {
            return;
        }

        // The order was cancelled or expired before this payment arrived. Completing it
        // would bring back an order whose ticket may already be booked by someone else,
        // so leave it cancelled. The customer was charged and needs a refund.
        if (order.status === OrderStatus.Cancelled) {
            console.warn(
                `Payment ${data.id} (stripe ${data.stripeId}) arrived for cancelled order ${order.id}: refund needed`
            );
            return;
        }

        order.status = OrderStatus.Complete;
        await order.save();
    }
}
