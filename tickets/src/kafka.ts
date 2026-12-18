import { KafkaJS } from "@confluentinc/kafka-javascript";

const brokers = (process.env.KAFKA_BROKERS ?? "localhost:9092").split(",");

const kafka = new KafkaJS.Kafka({
    kafkaJS: { clientId: "tickets-service", brokers },
});


export const producer = kafka.producer({
    kafkaJS: { idempotent: true, acks: -1 },
});