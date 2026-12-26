import "dotenv/config"; // must be first, so env vars exist before other modules read them
import mongoose from "mongoose";

import app from "./app.ts";
import connectDB from "./db/index.ts";
import { producer } from "./kafka.ts";
import { startListeners, stopListeners } from "./events/listeners/index.ts";

const PORT = process.env.PORT || 3000;

try {
    await connectDB();
    await producer.connect();

    await startListeners();

    const server = app.listen(PORT, () => {
        console.log(`Payments server is running on port ${PORT}`);
    });

    let shuttingDown = false;

    const shutdown = async (signal: string) => {
        if (shuttingDown) return; // ignore a second signal
        shuttingDown = true;
        console.log(`${signal} received, shutting down`);

        // Safety net: force exit if something hangs
        setTimeout(() => process.exit(1), 10_000).unref();

        try {
            // 1. no new requests, wait for the running ones
            await new Promise((resolve) => server.close(resolve));
            // 2. stop the listeners first: they may publish, so they need the producer
            await stopListeners();
            // 3. send anything still waiting, then disconnect Kafka
            await producer.disconnect();
            // 4. close the database
            await mongoose.disconnect();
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
