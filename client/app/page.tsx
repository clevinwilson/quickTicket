import Link from "next/link";
import { Suspense } from "react";

import { getSessionUser } from "@/lib/current-user";
import { connection } from "next/server";
import { getTickets } from "@/lib/tickets-api";

async function TicketList() {
  await connection();                    // from "next/server": wait for a real request, like getSessionUser does
  const res = await getTickets();

  if (res.status === 401) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center text-sm text-muted">
        Sign in to see the tickets.
      </p>
    );
  }

  const tickets = res.data.data.tickets;
  if (tickets.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center text-sm text-muted">
        No tickets yet.
      </p>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tickets.map((t) => (<li key={t.id}>
        <Link
          href={`/tickets/${t.id}`}
          className="group flex h-full flex-col justify-between gap-6 rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
        <div className="flex items-start justify-between gap-3">
          <h2 className="line-clamp-2 text-base font-semibold leading-snug tracking-tight">
            {t.title}
          </h2>
          {t.orderId && (
            <span className="shrink-0 rounded-full bg-danger/10 px-2.5 py-0.5 text-xs font-medium text-danger">
              Reserved
            </span>
          )}
        </div>

        <div className="flex items-end justify-between border-t border-border pt-4">
          <span className="text-xs uppercase tracking-wide text-muted">Price</span>
          <p className="text-xl font-semibold tabular-nums text-primary">{t.price}</p>
        </div>
        </Link>
      </li>))}
    </ul>
  );
}

// Shown while the tickets load: grey cards in the same grid, so the page does not jump
function TicketListSkeleton() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className="h-32 animate-pulse rounded-2xl border border-border bg-surface"
        />
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Welcome to QuickTicket</h1>
          <p className="mt-1 text-sm text-muted">Browse the tickets that are available.</p>
        </div>
        <Link
          href="/tickets/new"
          className="inline-flex h-10 shrink-0 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Create ticket
        </Link>
      </div>
      {/* The user depends on the request cookie, so it loads inside Suspense. */}
      <Suspense fallback={<TicketListSkeleton />}>
        <TicketList />
      </Suspense>
    </main>
  );
}
