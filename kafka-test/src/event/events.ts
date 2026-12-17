import { z } from 'zod';
import { Topics, type Topic } from './topics.ts';

// Every event in the system: topic name -> shape of its data
export const eventSchemas = {
  [Topics.TicketCreated]: z.object({
    id: z.string().min(1),
    title: z.string().min(1),
    price: z.number().positive(),
  }),
} satisfies Record<Topic, z.ZodType<{ id: string }>>; // every topic needs a schema, every event an id

// Gives the data type for a topic: EventData<typeof Topics.TicketCreated> = { id, title, price }
export type EventData<T extends Topic> = z.infer<(typeof eventSchemas)[T]>;