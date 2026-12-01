import { describe, expect, it } from "vitest";
import request from "supertest";

import app from "../../app.ts";
import { signup } from "../../test/auth-helper.ts";

describe("POST /api/users/signout", () => {
    it("clears the session cookie after a successful signout", async () => {
        const cookie = await signup();

        const res = await request(app)
            .post("/api/users/signout")
            .set("Cookie", cookie)
            .expect(200);

        expect(res.get("Set-Cookie")?.[0]).toMatch(/expires=Thu, 01 Jan 1970/i);
    });
});
