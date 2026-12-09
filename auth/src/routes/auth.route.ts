import { Router } from "express";
import { signup, signin, getCurrentUser, signout } from '../controllers/auth.controller.ts'
import { requireAuth, validate } from "@quickticket/common";
import { authMiddleware } from "../middlewares/auth.middleware.ts";
import { signinBodySchema, signupBodySchema } from "../schemas/auth.schema.ts";

const router = Router();


router.route("/signup").post(validate({ body: signupBodySchema }), signup);
router.route("/signin").post(validate({ body: signinBodySchema }), signin);
router.route("/currentuser").get(authMiddleware, requireAuth, getCurrentUser);
router.route("/signout").post(signout);

export default router;