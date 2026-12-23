import { KafkaJS } from "@confluentinc/kafka-javascript";

const brokers = (process.env.KAFKA_BROKERS ?? "localhost:9092").split(",");

// Name shown in Kafka's logs and metrics; set from the pod name in expiration-depl.yaml
const clientId = process.env.KAFKA_CLIENT_ID ?? "expiration-service";

const kafka = new KafkaJS.Kafka({
    kafkaJS: { clientId, brokers },
});

export const producer = kafka.producer({
    kafkaJS: { idempotent: true, acks: -1 },
});

// A consumer can only run() one listener, so each listener gets its own consumer.
// groupId must be the same on every pod (so pods share the work) and different per listener.
export const createConsumer = (groupId: string) => {
    return kafka.consumer({
        kafkaJS: { groupId, fromBeginning: true, autoCommit: false },
    });
};
