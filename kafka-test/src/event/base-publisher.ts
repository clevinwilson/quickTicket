// src/event/base-publisher.ts
import type { KafkaJS } from '@confluentinc/kafka-javascript';
import { eventSchemas, type EventData } from './events.ts';
import type { Topic } from './topics.ts';

// T is the topic. Choosing T also fixes the data type.
export abstract class BasePublisher<T extends Topic> {
  abstract readonly topic: T; // the child class must set this
  private readonly producer: KafkaJS.Producer;

  // The producer comes from outside, so the whole app shares one connection
  constructor(producer: KafkaJS.Producer) {
    this.producer = producer;
  }

  async publish(data: EventData<T>): Promise<void> {
    const event = eventSchemas[this.topic].parse(data); // runtime check, throws if wrong

    await this.producer.send({
      topic: this.topic,
      messages: [{ key: event.id, value: JSON.stringify(event) }],
    });

    console.log(`Published ${this.topic} key=${event.id}`);
  }
}