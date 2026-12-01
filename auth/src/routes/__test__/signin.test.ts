import { describe, expect, it } from "vitest";
import request from "supertest";

import app from "../../app.ts";
import { signup } from "../../test/auth-helper.ts";

describe("POST /api/users/signin", () => {
    it("fails for an email that does not exist", async () => {
        await request(app)
            .post("/api/users/signin")
            .send({ email: "nobody@test.com", password: "password123" })
            .expect(404);
    });

    it("returns 401 for a wrong password", async () => {
        await signup("test@test.com", "password123");

        await request(app)
            .post("/api/users/signin")
            .send({ email: "test@test.com", password: "wrong-password" })
            .expect(401);
    });

    it("sets a session cookie for valid credentials", async () => {
        await signup("test@test.com", "password123");

        const res = await request(app)
            .post("/api/users/signin")
            .send({ email: "test@test.com", password: "password123" })
            .expect(201);

        expect(res.get("Set-Cookie")).toBeDefined();
    });
});
