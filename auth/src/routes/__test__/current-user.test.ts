import { describe, expect, it } from "vitest";
import request from "supertest";

import app from "../../app.ts";
import { signup } from "../../test/auth-helper.ts";

describe("GET /api/users/currentuser", () => {
    it("returns the signed-in user", async () => {
        const cookie = await signup("test@test.com");

        const res = await request(app)
            .get("/api/users/currentuser")
            .set("Cookie", cookie)
            .expect(200);

        expect(res.body.data.currentUser.email).toBe("test@test.com");
    });

    it("returns 401 when not signed in", async () => {
        await request(app).get("/api/users/currentuser").expect(401);
    });
});

describe("POST /api/users/signout", () => {
    it("clears the session cookie", async () => {
        const cookie = await signup();

        const res = await request(app)
            .post("/api/users/signout")
            .set("Cookie", cookie)
            .expect(200);

        // cookie-session clears the cookie by expiring it in 1970
        expect(res.get("Set-Cookie")?.[0]).toMatch(/expires=Thu, 01 Jan 1970/i);
    });
});
