import request from "supertest";
import { expect, it } from "vitest";

import app from "../../app.ts";
import { signin } from "../../test/auth-helper.ts";

it("returns 400 'not valid JSON' only for a body that really is not JSON", async () => {
    const res = await request(app)
        .post("/api/payments")
        .set("Cookie", signin())
        .set("Content-Type", "application/json")
        .send('{"paymentMethodId": "pm_card_visa",}'); // trailing comma

    expect(res.status).toEqual(400);
    expect(res.body.message).toEqual("Request body is not valid JSON");
});
