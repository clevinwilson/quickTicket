import "dotenv/config"; // must be first, so env vars exist before kafka.ts reads them

import { producer } from "./kafka.ts";

try {
    await producer.connect();

    console.log("Expiration service is running");

    let shuttingDown = false;

    const shutdown = async (signal: string) => {
        if (shuttingDown) return; // ignore a second signal
        shuttingDown = true;
        console.log(`${signal} received, shutting down`);

        // Safety net: force exit if something hangs
        setTimeout(() => process.exit(1), 10_000).unref();

        try {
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
