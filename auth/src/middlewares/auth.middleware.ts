import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

import { currentUserSchema } from "../schemas/auth.schema.ts";

/**
 * Reads the JWT from the session cookie and, if it is valid, attaches the
 * user's identity to `req.currentUser`.
 *
 * It never rejects the request: a missing, expired or tampered token just
 * leaves `req.currentUser` undefined. Deciding whether a route *requires* a
 * signed-in user is a separate concern (a `requireAuth` middleware), so routes
 * like /currentuser can answer "nobody" with a 200.
 */
export const authMiddleware: RequestHandler = (req, _res, next) => {
    const token = req.session?.jwt;
    if (typeof token !== "string") {
        return next();
    }

    const secret = process.env.ACCESS_TOKEN_SECRET;
    if (!secret) {
        // Misconfiguration, not a client problem - surface it as a 500.
        return next(new Error("ACCESS_TOKEN_SECRET is not configured"));
    }

    try {
        const payload = jwt.verify(token, secret);

        // The payload also carries `iat`; the schema keeps only id + email and
        // rejects a token whose shape we did not sign.
        const parsed = currentUserSchema.safeParse(payload);
        if (parsed.success) {
            req.currentUser = parsed.data;
        }
    } catch {
        // Invalid signature / malformed token: treat as signed out.
    }

    next();
};
