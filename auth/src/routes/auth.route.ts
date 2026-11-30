import { Router } from "express";
import { signup, signin, getCurrentUser } from '../controllers/auth.controller.ts'
import { authMiddleware } from "../middlewares/auth.middleware.ts";
import { validate } from "../middlewares/validate.ts";
import { signinBodySchema, signupBodySchema } from "../schemas/auth.schema.ts";

const router = Router();


router.route("/signup").post(validate({ body: signupBodySchema }), signup);
router.route("/signin").post(validate({ body: signinBodySchema }), signin);
router.route("/currentuser").get(authMiddleware, getCurrentUser);

export default router;