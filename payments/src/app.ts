import express from "express";
import cookieSession from "cookie-session";

import { errorHandler, notFoundHandler } from "@quickticket/common";
import paymentRoutes from "./routes/payment.route.ts";

const app = express();
app.set("trust proxy", true); // traffic arrives through the ingress proxy, so trust it
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(
    cookieSession({
        signed: false,
        secure: process.env.NODE_ENV === "production",
    })
);

app.use("/api/payments", paymentRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
