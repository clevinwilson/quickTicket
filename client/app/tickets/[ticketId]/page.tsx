import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";

import { getTicket } from "@/lib/tickets-api";
import { purchaseTicketAction } from "./actions";
import { PurchaseButton } from "./purchase-button";

async function TicketDetails({ params }: { params: Promise<{ ticketId: string }> }) {
  const { ticketId } = await params;
  await connection();                       // depends on the request cookie, like your list

  const res = await getTicket(ticketId);

  if (res.status === 401) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center text-sm text-muted">
        Sign in to see this ticket.
      </p>
    );
  }
  if (res.status !== 200) notFound();       // 404 or 400: show the not-found page

  const ticket = res.data.data.ticket;

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-2xl font-semibold leading-snug tracking-tight">{ticket.title}</h1>
        {ticket.orderId && (
          <span className="shrink-0 rounded-full bg-danger/10 px-2.5 py-0.5 text-xs font-medium text-danger">
            Reserved
          </span>
        )}
      </div>

      <div className="mt-8 flex items-end justify-between border-t border-border pt-5">
        <span className="text-xs uppercase tracking-wide text-muted">Price</span>
        <p className="text-3xl font-semibold tabular-nums text-primary">{ticket.price}</p>
      </div>

      {/* bind() passes the ticket id to the action; the form still works before JavaScript loads */}
      <form action={purchaseTicketAction.bind(null, ticket.id)} className="mt-6">
        <PurchaseButton disabled={Boolean(ticket.orderId)} />
      </form>
    </div>
  );
}

export default function TicketPage(props: PageProps<"/tickets/[ticketId]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <Link href="/" className="text-sm font-medium text-muted hover:text-primary">
        ← Back to tickets
      </Link>
      <Suspense fallback={<div className="h-44 animate-pulse rounded-2xl border border-border bg-surface" />}>
        <TicketDetails params={props.params} />
      </Suspense>
    </main>
  );
}
