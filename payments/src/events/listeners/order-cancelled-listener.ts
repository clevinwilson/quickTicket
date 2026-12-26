import { BaseListener, OrderStatus, Topics, type OrderCancelledData } from "@quickticket/common";

import { Order } from "../../models/order.model.ts";

export class OrderCancelledListener extends BaseListener<typeof Topics.OrderCancelled> {
    readonly topic = Topics.OrderCancelled;

    async onMessage(data: OrderCancelledData): Promise<void> {
        const { id, version } = data;

        const order = await Order.findById(id);

        if (order && order.version >= version) return;

        if (!order || order.version !== version - 1) {
            throw new Error(`Order ${id} is not at version ${version - 1} yet`);
        }
        
        order.set({ status: OrderStatus.Cancelled, version });
        await order.save();
    }
}
