import { BaseListener, Topics, type TicketCreatedData } from '@quickticket/common';

export class TicketCreatedListener extends BaseListener<typeof Topics.TicketCreated> {
  readonly topic = Topics.TicketCreated;

  async onMessage(data: TicketCreatedData): Promise<void> {
    console.log('Ticket created:', data.id, data.title, data.price, data.userId); // fully typed
  }
}
