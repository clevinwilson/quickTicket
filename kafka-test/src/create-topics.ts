import { Topics } from '@quickticket/common';
import { kafka } from './kafka.ts';

const admin = kafka.admin(); // admin manages topics, it doesn't send messages
await admin.connect();

const existing = await admin.listTopics();
const missing = Object.values(Topics).filter((topic) => !existing.includes(topic));

if (missing.length > 0) {
  await admin.createTopics({
    // 3 partitions = up to 3 listeners of one group working in parallel
    topics: missing.map((topic) => ({ topic, numPartitions: 3, replicationFactor: 1 })),
  });
}

console.log('Created topics:', missing);
await admin.disconnect();