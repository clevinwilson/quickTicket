import jwt from "jsonwebtoken";
import mongoose from "mongoose";

/**
 * Builds a session cookie for a signed-in user WITHOUT calling the auth
 * service, so the tickets tests stay isolated from it.
 *
 * It replicates what the auth service does on signup/signin:
 *   1. sign a JWT with payload { id, email } using ACCESS_TOKEN_SECRET
 *   2. store it in the session as { jwt: <token> }
 *   3. cookie-session (signed: false) serialises the session as base64 JSON
 *      into a cookie named "session"
 *
 *   const cookie = signin();
 *   await request(app).post("/api/tickets").set("Cookie", cookie).send({ ... });
 */
export const signin = (
    email = "test@test.com",
    id = new mongoose.Types.ObjectId().toHexString()
): string[] => {
    const secret = process.env.ACCESS_TOKEN_SECRET;
    if (!secret) {
        throw new Error("ACCESS_TOKEN_SECRET is not configured for tests");
    }

    // Same payload shape as the auth service's generateAccessToken().
    const token = jwt.sign({ id, email }, secret);

    const sessionJson = JSON.stringify({ jwt: token });
    const base64 = Buffer.from(sessionJson).toString("base64");

    // Supertest's .set("Cookie", ...) expects an array of "name=value" strings.
    return [`session=${base64}`];
};
