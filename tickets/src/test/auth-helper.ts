import request from "supertest";

import app from "../app.ts";

/**
 * Signs up a user and returns the session cookie, for testing routes that need
 * a signed-in user:
 *
 *   const cookie = await signup();
 *   await request(app).get("/api/users/currentuser").set("Cookie", cookie);
 */
export const signup = async (
    email = "test@test.com",
    password = "password123"
): Promise<string[]> => {
    const res = await request(app)
        .post("/api/users/signup")
        .send({ email, password })
        .expect(201);

    const cookie = res.get("Set-Cookie");
    if (!cookie) {
        throw new Error("Signup did not return a session cookie");
    }
    return cookie;
};
