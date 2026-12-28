import Stripe from "stripe";

const key = process.env.STRIPE_KEY;
if (!key) throw new Error("STRIPE_KEY is not defined");

export const stripe = new Stripe(key);