import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { isValidObjectId } from "mongoose";

import { currentUserSchema } from "../schemas/auth.schema.ts";
import { User } from "../models/users.model.ts";
import { ApiError } from "../utils/api-error.ts";

/**
 * Reads the JWT from the session cookie and, if it is valid, attaches the
 * user's identity to `req.currentUser`.
 *
 * It never rejects the request: a missing, expired or tampered token just
 * leaves `req.currentUser` undefined. Deciding whether a route *requires* a
 * signed-in user is a separate concern (a `requireAuth` middleware), so routes
 * like /currentuser can answer "nobody" with a 200.
 */
export const authMiddleware: RequestHandler = async (req, _res, next) => {
    const token = req.session?.jwt;
    if (typeof token !== "string") {
        return next();
    }

    const secret = process.env.ACCESS_TOKEN_SECRET;
    if (!secret) {
        // Misconfiguration, not a client problem - surface it as a 500.
        return next(new Error("ACCESS_TOKEN_SECRET is not configured"));
    }

    // 1. Verify the signature. jwt.verify returns `string | JwtPayload`, so the
    //    payload is untyped until the schema below checks its shape.
    let payload: unknown;
    try {
        payload = jwt.verify(token, secret);
    } catch {
        // Invalid signature / malformed / expired token: treat as signed out.
        return next();
    }

    const parsed = currentUserSchema.safeParse(payload);
    if (!parsed.success || !isValidObjectId(parsed.data.id)) {
        return next();
    }

    // 2. Confirm the user still exists, so a deleted account's token stops
    //    working. Outside the try above on purpose: a database failure is a
    //    500, not a silent "signed out".
    try {
        const user = await User.findById(parsed.data.id);
        if (user) {
            // The User model types `email` as unknown, so the schema both
            // types and checks the DB value instead of a cast.
            req.currentUser = currentUserSchema.parse({ id: user.id, email: user.email });
        } else {
            // Token is valid but the account no longer exists: treat as signed
            // out and drop the stale cookie so the browser stops sending it.
            req.session = null;
        }
        next();
    } catch (error) {
        next(error);
    }
};

/**
 * Rejects the request with a 401 unless authMiddleware found a signed-in user.
 * Always mount it AFTER authMiddleware:
 *
 *   router.get("/orders", authMiddleware, requireAuth, handler);
 */
export const requireAuth: RequestHandler = (req, _res, next) => {
    if (!req.currentUser) {
        return next(new ApiError(401, "Not authorized"));
    }
    next();
};
