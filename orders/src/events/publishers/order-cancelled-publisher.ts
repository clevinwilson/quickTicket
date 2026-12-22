import { BasePublisher, Topics } from '@quickticket/common';

export class OrderCancelledPublisher extends BasePublisher<typeof Topics.OrderCancelled> {
  readonly topic = Topics.OrderCancelled;
}
