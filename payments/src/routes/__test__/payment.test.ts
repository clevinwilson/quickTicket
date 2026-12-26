import request from "supertest";
import { expect, it } from "vitest";

import app from "../../app.ts";

it("returns 404 for a route that does not exist", async () => {
    await request(app).get("/api/payments/does-not-exist").expect(404);
});

it("has no endpoints under /api/payments yet", async () => {
    await request(app).get("/api/payments").expect(404);
    await request(app).post("/api/payments").send({}).expect(404);
});
