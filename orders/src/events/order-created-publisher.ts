import { BasePublisher, Topics } from '@quickticket/common';

export class OrderCreatedPublisher extends BasePublisher<typeof Topics.OrderCreated> {
  readonly topic = Topics.OrderCreated;
}
