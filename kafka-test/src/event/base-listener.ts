import type { KafkaJS } from '@confluentinc/kafka-javascript';
import { eventSchemas, type EventData } from './events.ts';
import type { Topic } from './topics.ts';

export abstract class BaseListener<T extends Topic> {
  abstract readonly topic: T;
  abstract onMessage(data: EventData<T>): Promise<void>; // the child's business logic

  private readonly consumer: KafkaJS.Consumer;

  constructor(consumer: KafkaJS.Consumer) {
    this.consumer = consumer;
  }

  async listen(): Promise<void> {
    await this.consumer.subscribe({ topics: [this.topic] });

    await this.consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        const position = `${topic}[${partition}]@${message.offset}`; // for logs
        const data = this.parse(message.value);

        if (data) {
          console.log(`Received ${position}`);
          await this.onMessage(data); // if this throws, we don't commit, so it is retried
        } else {
          console.error(`Skipped invalid message ${position}`); // retrying bad data never helps
        }

        // Like msg.ack(). +1 because we save the NEXT offset to read.
        await this.consumer.commitOffsets([
          { topic, partition, offset: (BigInt(message.offset) + 1n).toString() },
        ]);
      },
    });
  }

  // Bytes -> JSON -> validated data, or null if the message is bad
  private parse(value: Buffer | null): EventData<T> | null {
    try {
      const json: unknown = JSON.parse(value?.toString() ?? '');
      return eventSchemas[this.topic].parse(json) as EventData<T>;
    } catch (err) {
      console.error(err);
      return null;
    }
  }
}