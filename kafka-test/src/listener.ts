import { TicketCreatedListener } from './event/ticket-created-listener.ts';
import { kafka } from './kafka.ts';

const consumer = kafka.consumer({
  // groupId = queue group. fromBeginning only matters when the group has no saved offset.
  kafkaJS: { groupId: 'kafka-test', fromBeginning: true, autoCommit: false },
});
await consumer.connect();
await new TicketCreatedListener(consumer).listen();

// Leave the group cleanly so another listener takes over immediately
const shutdown = async () => {
  await consumer.disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown); // Ctrl+C
process.on('SIGTERM', shutdown); // Kubernetes stopping the pod