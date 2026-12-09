import { createAuthMiddleware } from "@quickticket/common";
import { isValidObjectId } from "mongoose";

import { User } from "../models/users.model.ts";

/** The shared auth middleware, wired to this service's user collection. */
export const authMiddleware = createAuthMiddleware(async (id) =>
    isValidObjectId(id) ? User.findById(id) : null
);
