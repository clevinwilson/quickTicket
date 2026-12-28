import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";

import { getOrders } from "@/lib/orders-api";

const statusStyles: Record<string, { label: string; classes: string }> = {
  created: { label: "Awaiting payment", classes: "bg-primary/10 text-primary" },
  "awaiting:payment": { label: "Awaiting payment", classes: "bg-primary/10 text-primary" },
  complete: { label: "Paid", classes: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  cancelled: { label: "Expired", classes: "bg-danger/10 text-danger" },
};

async function OrderList() {
  await connection();                       // depends on the request cookie
  const res = await getOrders();

  return (
    <>
        {res.status === 401 ? (
          <p className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center text-sm text-muted">
            Sign in to see your orders.
          </p>
        ) : res.data.data.orders.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center text-sm text-muted">
            No orders yet.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {res.data.data.orders.map((o) => {
              const status = statusStyles[o.status] ?? { label: o.status, classes: "bg-border text-muted" };
              return (
                <li key={o.id}>
                  <Link
                    href={`/orders/${o.id}`}
                    className="group flex h-full flex-col justify-between gap-6 rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="line-clamp-2 text-base font-semibold leading-snug tracking-tight">{o.ticket.title}</h2>
                        <p className="mt-1 truncate font-mono text-xs text-muted">Order {o.id}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${status.classes}`}>
                        {status.label}
                      </span>
                    </div>
  
                    <div className="flex items-end justify-between border-t border-border pt-4">
                      <span className="text-xs uppercase tracking-wide text-muted">Total</span>
                      <p className="text-xl font-semibold tabular-nums text-primary">{o.ticket.price}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
    </>
  );
}

export default function OrdersPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">My orders</h1>
        <p className="mt-1 text-sm text-muted">The tickets you have ordered.</p>
      </div>
      {/* The orders depend on the request cookie, so they load inside Suspense. */}
      <Suspense fallback={<div className="h-32 animate-pulse rounded-2xl border border-border bg-surface" />}>
        <OrderList />
      </Suspense>
    </main>
  );
}
