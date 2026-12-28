import { BasePublisher, Topics } from '@quickticket/common';

export class PaymentCreatedPublisher extends BasePublisher<typeof Topics.PaymentCreated> {
    readonly topic = Topics.PaymentCreated;
}
