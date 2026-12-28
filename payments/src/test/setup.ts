import { afterAll, beforeAll, beforeEach, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

// Tests never call Stripe: the client is replaced with a fake that approves every payment.
vi.mock("../stripe.ts", () => ({
    stripe: {
        paymentIntents: {
            create: vi.fn().mockResolvedValue({ id: "pi_test", status: "succeeded" }),
        },
    },
}));

/**
 * Each test file gets its own throwaway MongoDB running in memory, so tests
 * never touch a real database and files can run in parallel without sharing data.
 */
let mongo: MongoMemoryServer;

beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
});

// Start every test from an empty database so tests can't affect each other.
beforeEach(async () => {
    const collections = (await mongoose.connection.db?.collections()) ?? [];
    for (const collection of collections) {
        await collection.deleteMany({});
    }
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
});
