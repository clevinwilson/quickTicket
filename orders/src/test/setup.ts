import { afterAll, beforeAll, beforeEach } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";

/**
 * Each test file gets its own throwaway MongoDB running in memory, so tests
 * never touch a real database and files can run in parallel without sharing data.
 * It is a replica set because the orders database is one (transactions need it).
 */
let mongo: MongoMemoryReplSet;

beforeAll(async () => {
    mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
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
