// src/publisher.ts
import { TicketCreatedPublisher } from './event/ticket-created-publisher.ts';
import { kafka } from './kafka.ts';

// acks -1: wait for all in-sync copies. idempotent: the producer's own retries don't create duplicates.
const producer = kafka.producer({ kafkaJS: { idempotent: true, acks: -1 } });
await producer.connect();

try {
  await new TicketCreatedPublisher(producer).publish({
    id: '123',
    title: 'concert',
    price: 20,
    userId: 'user-1',
    version: 0, 
  });
} finally {
  await producer.disconnect(); // runs even if publish fails
}