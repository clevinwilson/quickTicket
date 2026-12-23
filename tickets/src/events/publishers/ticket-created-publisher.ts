import { BasePublisher, Topics } from '@quickticket/common';

export class TicketCreatedPublisher extends BasePublisher<typeof Topics.TicketCreated> {
  readonly topic = Topics.TicketCreated;
}
