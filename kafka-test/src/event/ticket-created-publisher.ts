import { BasePublisher } from './base-publisher.ts';
import { Topics } from './topics.ts';

export class TicketCreatedPublisher extends BasePublisher<typeof Topics.TicketCreated> {
  readonly topic = Topics.TicketCreated;
}