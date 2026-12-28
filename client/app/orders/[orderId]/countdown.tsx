"use client";

import { useEffect, useState, type ReactNode } from "react";

// Time left box for an open order. `children` (the card form, passed in by the page) is shown
// only while time remains; at zero both are replaced by an "expired" message. `expiresAt` is an ISO date.
export function PaymentPanel({ expiresAt, children }: { expiresAt: string; children: ReactNode }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const secondsLeft = Math.max(0, Math.round((new Date(expiresAt).getTime() - now) / 1000));

  if (secondsLeft === 0) {
    return (
      <p
        role="alert"
        className="mt-6 rounded-xl bg-danger/10 px-4 py-3 text-center text-sm font-medium text-danger"
      >
        This order has expired. The time to complete it is over.
      </p>
    );
  }

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const seconds = String(secondsLeft % 60).padStart(2, "0");

  return (
    <>
      <div className="mt-6 flex items-center justify-between gap-3 rounded-xl bg-background p-4 text-sm">
        <span className="text-muted">Time left to complete</span>
        {/* The server and the browser read the clock at different moments, so the text may
            differ on the first render: that is expected, hence suppressHydrationWarning. */}
        <span
          className={`font-mono text-2xl font-semibold tabular-nums ${secondsLeft < 120 ? "text-danger" : ""}`}
          suppressHydrationWarning
        >
          {minutes}:{seconds}
        </span>
      </div>

      {children}
    </>
  );
}
