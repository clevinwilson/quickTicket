import { KafkaJS } from '@confluentinc/kafka-javascript';

// Pods set KAFKA_BROKERS=kafka-srv:29092. On your laptop the default is used.
const brokers = (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(',');

export const kafka = new KafkaJS.Kafka({
  kafkaJS: { clientId: 'kafka-test', brokers }, // clientId is the name shown in Kafka's logs
});