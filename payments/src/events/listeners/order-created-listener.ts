import { BaseListener, Topics, type OrderCreatedData } from "@quickticket/common";

import { Order } from "../../models/order.model.ts";

// Keeps the payments service's own copy of every order, so a payment can be
// checked against it without calling the orders service.
export class OrderCreatedListener extends BaseListener<typeof Topics.OrderCreated> {
    readonly topic = Topics.OrderCreated;

    async onMessage(data: OrderCreatedData): Promise<void> {
        const { id, status, userId, version, ticket } = data;

        // $setOnInsert: a redelivered event finds the order already there and leaves it
        // alone, so it can never overwrite a newer version.
        await Order.updateOne(
            { _id: id },
            { $setOnInsert: { status, userId, version, price: ticket.price } },
            { upsert: true }
        );
    }
}
