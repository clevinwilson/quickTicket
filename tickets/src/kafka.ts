import { KafkaJS } from "@confluentinc/kafka-javascript";

const brokers = (process.env.KAFKA_BROKERS ?? "localhost:9092").split(",");

// Name shown in Kafka's logs and metrics; set in .env (KAFKA_CLIENT_ID)
const clientId = process.env.KAFKA_CLIENT_ID ?? "tickets-service";

const kafka = new KafkaJS.Kafka({
    kafkaJS: { clientId, brokers },
});


export const producer = kafka.producer({
    kafkaJS: { idempotent: true, acks: -1 },
});