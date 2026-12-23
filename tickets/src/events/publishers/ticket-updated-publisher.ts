import { BasePublisher, Topics } from '@quickticket/common';

export class TicketUpdatedPublisher extends BasePublisher<typeof Topics.TicketUpdated> {
  readonly topic = Topics.TicketUpdated;
}
