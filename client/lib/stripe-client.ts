import { loadStripe } from "@stripe/stripe-js";

// Create it once at module level: calling loadStripe on every render reloads Stripe's script.
export const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);