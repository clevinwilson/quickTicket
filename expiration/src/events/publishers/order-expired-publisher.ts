import { BasePublisher, Topics } from '@quickticket/common';

export class OrderExpiredPublisher extends BasePublisher<typeof Topics.OrderExpired> {
    readonly topic = Topics.OrderExpired;
}
