import { BaseListener, Topics, type OrderCreatedData } from '@quickticket/common';

import  { expirationQueue } from '../../queues/expiration-queue.ts'

export class OrderCreatedListener extends BaseListener<typeof Topics.OrderCreated> {
    readonly topic = Topics.OrderCreated;

    async onMessage(data: OrderCreatedData): Promise<void> {
        const { id: orderId, expiresAt } = data;
        const delay = new Date(expiresAt).getTime() - new Date().getTime();

        await expirationQueue.add(
            "expire-order",
            { orderId },
            {
                delay,                 // milliseconds until expiresAt (about 900000)
                jobId: orderId,        // see below
                removeOnComplete: true,
                attempts: 3,
                backoff: { type: "exponential", delay: 1000 },
            }
        );
    }
}
