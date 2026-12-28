import type { Metadata } from "next";

import { NewTicketForm } from "./new-ticket-form";

export const metadata: Metadata = {
  title: "New ticket",
};

export default function NewTicketPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
          <h1 className="text-xl font-semibold tracking-tight">Create a ticket</h1>
          <p className="mt-1 mb-6 text-sm text-muted">Add a title and a price for your ticket.</p>

          <NewTicketForm />
        </div>
      </div>
    </main>
  );
}
