import { BaseListener } from './base-listener.ts';
import type { EventData } from './events.ts';
import { Topics } from './topics.ts';

export class TicketCreatedListener extends BaseListener<typeof Topics.TicketCreated> {
  readonly topic = Topics.TicketCreated;

  async onMessage(data: EventData<typeof Topics.TicketCreated>): Promise<void> {
    console.log('Ticket created:', data.id, data.title, data.price); // fully typed
  }
}