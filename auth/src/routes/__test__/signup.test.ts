import { describe, expect, it } from "vitest";
import request from "supertest";

import app from "../../app.ts";

describe("POST /api/users/signup", () => {
    it("returns 201 and the user on a valid signup", async () => {
        const res = await request(app)
            .post("/api/users/signup")
            .send({ email: "test@test.com", password: "password123" })
            .expect(201);

        expect(res.body.data.user.email).toBe("test@test.com");
        // toJSON must never leak the password hash
        expect(res.body.data.user.password).toBeUndefined();
    });

    it("sets a session cookie after a successful signup", async () => {
        const res = await request(app)
            .post("/api/users/signup")
            .send({ email: "test@test.com", password: "password123" })
            .expect(201);

        expect(res.get("Set-Cookie")).toBeDefined();
    });

    it("returns 400 for an invalid email", async () => {
        await request(app)
            .post("/api/users/signup")
            .send({ email: "not-an-email", password: "password123" })
            .expect(400);
    });

    it("returns 400 for missing email and password", async () => {
        await request(app)
            .post("/api/users/signup")
            .send({})
            .expect(400);
    });

    it("returns 400 for a password shorter than 8 characters", async () => {
        await request(app)
            .post("/api/users/signup")
            .send({ email: "test@test.com", password: "short" })
            .expect(400);
    });

    it("returns 400 when email or password is missing", async () => {
        await request(app).post("/api/users/signup").send({ email: "test@test.com" }).expect(400);
        await request(app).post("/api/users/signup").send({ password: "password123" }).expect(400);
    });

    it("returns 409 for a duplicate email", async () => {
        await request(app)
            .post("/api/users/signup")
            .send({ email: "test@test.com", password: "password123" })
            .expect(201);

        await request(app)
            .post("/api/users/signup")
            .send({ email: "test@test.com", password: "password123" })
            .expect(409);
    });
});
