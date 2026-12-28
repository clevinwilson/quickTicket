import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";

import { getOrder } from "@/lib/orders-api";
import { PaymentPanel } from "./countdown";
import { PaymentForm } from "./payment-form";

const statusLabels: Record<string, { label: string; classes: string }> = {
  created: { label: "Awaiting payment", classes: "bg-primary/10 text-primary" },
  "awaiting:payment": { label: "Awaiting payment", classes: "bg-primary/10 text-primary" },
  complete: { label: "Paid", classes: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  cancelled: { label: "Expired", classes: "bg-danger/10 text-danger" },
};

async function OrderDetails({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  await connection();                       // depends on the request cookie

  const res = await getOrder(orderId);

  if (res.status === 401) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center text-sm text-muted">
        Sign in to see this order.
      </p>
    );
  }
  if (res.status !== 200) notFound();       // 404, 403 or an invalid id

  const order = res.data.data.order;
  const status = statusLabels[order.status] ?? { label: order.status, classes: "bg-border text-muted" };
  const isOpen = order.status === "created" || order.status === "awaiting:payment";

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold leading-snug tracking-tight">{order.ticket.title}</h1>
          <p className="mt-1 truncate font-mono text-xs text-muted">Order {order.id}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${status.classes}`}>
          {status.label}
        </span>
      </div>

      <div className="mt-8 flex items-end justify-between border-t border-border pt-5">
        <span className="text-xs uppercase tracking-wide text-muted">Total</span>
        <p className="text-3xl font-semibold tabular-nums text-primary">{order.ticket.price}</p>
      </div>

      {isOpen && (
        <PaymentPanel expiresAt={order.expiresAt}>
          <PaymentForm orderId={order.id} />
        </PaymentPanel>
      )}
    </div>
  );
}

export default function OrderPage(props: PageProps<"/orders/[orderId]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <Link href="/" className="text-sm font-medium text-muted hover:text-primary">
        ← Back to tickets
      </Link>
      <Suspense fallback={<div className="h-56 animate-pulse rounded-2xl border border-border bg-surface" />}>
        <OrderDetails params={props.params} />
      </Suspense>
    </main>
  );
}
