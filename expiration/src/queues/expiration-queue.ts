import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";

import { OrderExpiredPublisher } from "../events/publishers/order-expired-publisher.ts";
import { producer } from "../kafka.ts";

const QUEUE_NAME = "order-expiration";

// BullMQ 6 does not bundle a Redis client: ioredis is installed separately, and
// in native ESM we pass BullMQ a ready-made client instead of connection options.
const createConnection = () =>
    new Redis({
        host: process.env.REDIS_HOST ?? "localhost",
        port: Number(process.env.REDIS_PORT ?? 6379),
        maxRetriesPerRequest: null, // required for workers
    });

interface ExpirationJob { orderId: string }


const queueConnection = createConnection();
const workerConnection = createConnection();

export const expirationQueue = new Queue<ExpirationJob>(QUEUE_NAME, { connection: queueConnection });

let worker: Worker<ExpirationJob> | undefined;

export const startExpirationWorker = () => {
    worker = new Worker<ExpirationJob>(
        QUEUE_NAME,
        async (job) => {
            console.log(`Order ${job.data.orderId} expired`);

            await new OrderExpiredPublisher(producer).publish({ id: job.data.orderId });
        },
        { connection: workerConnection }
    );
    worker.on("failed", (job, err) => console.error(`Job ${job?.id} failed`, err));
};

export const stopExpirationWorker = async () => {
    await worker?.close();           // waits for a running job to finish
    await expirationQueue.close();
    workerConnection.disconnect();
    queueConnection.disconnect();
};
