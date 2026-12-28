"use client";

import { CardElement, Elements, useElements, useStripe } from "@stripe/react-stripe-js";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { stripePromise } from "@/lib/stripe-client";
import { payOrderAction } from "./actions";

function CardForm({ orderId }: { orderId: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paid, setPaid] = useState(false);

  async function handlePay() {
    if (!stripe || !elements) return;
    const card = elements.getElement(CardElement);
    if (!card) return;

    setBusy(true);
    setError(null);

    // Card details go from the browser straight to Stripe, which returns a pm_... id.
    const { paymentMethod, error: stripeError } = await stripe.createPaymentMethod({ type: "card", card });
    if (stripeError) {
      setError(stripeError.message ?? "Card details are not valid.");
      setBusy(false);
      return;
    }

    const result = await payOrderAction(orderId, paymentMethod.id);
    if (!result.success) {
      setError(result.error);
      setBusy(false);
      return;
    }

    // The payment is saved; the order turns "Paid" a moment later (Kafka). Refresh a few times.
    setPaid(true);
    [1500, 3500, 6000].forEach((ms) => setTimeout(() => router.refresh(), ms));
  }

  if (paid) {
    return (
      <p role="status" className="mt-4 rounded-xl bg-primary/10 px-4 py-3 text-center text-sm font-medium text-primary">
        Payment received. Updating your order...
      </p>
    );
  }

  return (
    <div className="mt-4">
      <div className="rounded-xl border border-border bg-background px-3 py-3">
        {/* The card field is inside Stripe's iframe, so Tailwind classes can't reach it: its colors are set here. */}
        <CardElement
          options={{
            hidePostalCode: true,
            style: {
              base: {
                color: "#ffffff",
                iconColor: "#ffffff",
                fontSize: "16px",
                "::placeholder": { color: "#9ca3af" },
              },
              invalid: { color: "#f87171", iconColor: "#f87171" },
            },
          }}
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="button" className="mt-4" onClick={handlePay} disabled={!stripe || busy}>
        {busy ? "Processing..." : "Pay"}
      </Button>
    </div>
  );
}

export function PaymentForm({ orderId }: { orderId: string }) {
  return (
    <Elements stripe={stripePromise}>
      <CardForm orderId={orderId} />
    </Elements>
  );
}
