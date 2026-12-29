import "dotenv/config"; // must be first, so env vars exist before kafka.ts reads them

import { producer } from "./kafka.ts";
import { startListeners, stopListeners } from "./events/listeners/index.ts";
import { startExpirationWorker, stopExpirationWorker } from "./queues/expiration-queue.ts";

try {
    await producer.connect();
    startExpirationWorker(); 
    await startListeners();

    console.log("Expiration service is running successfully");

    let shuttingDown = false;

    const shutdown = async (signal: string) => {
        if (shuttingDown) return; // ignore a second signal
        shuttingDown = true;
        console.log(`${signal} received, shutting down`);

        // Safety net: force exit if something hangs
        setTimeout(() => process.exit(1), 10_000).unref();

        try {
            // stop the listeners first: they publish events, so they need the producer
            await stopListeners();
            await stopExpirationWorker();
            await producer.disconnect();
            console.log("Shutdown complete");
            process.exit(0);
        } catch (err) {
            console.log(err);
            process.exit(1);
        }
    };

    process.on("SIGTERM", () => shutdown("SIGTERM")); // Kubernetes stopping the pod
    process.on("SIGINT", () => shutdown("SIGINT")); // Ctrl+C
} catch (err) {
    console.log(err);
    process.exit(1);
}
