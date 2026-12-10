import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        environment: "node",
        // Runs before every test file: starts an in-memory MongoDB and connects mongoose.
        setupFiles: ["./src/test/setup.ts"],
        // Env vars the app reads at runtime. Tests never load .env.
        // Must match what the helper in src/test/auth-helper.ts signs with.
        env: {
            ACCESS_TOKEN_SECRET: "test-access-token-secret",
        },
        // The first run downloads the MongoDB binary (~100MB), which can take a while.
        hookTimeout: 120_000,
    },
});
