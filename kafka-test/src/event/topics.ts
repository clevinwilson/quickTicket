export const Topics = {
  TicketCreated: 'ticket.created',
} as const;

export type Topic = (typeof Topics)[keyof typeof Topics];
