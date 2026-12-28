"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createTicketAction, type FormState } from "./actions";

export function NewTicketForm() {
  // state = what the action last returned (errors, typed values); pending = request running
  const [state, formAction, pending] = useActionState<FormState, FormData>(createTicketAction, {});

  return (
    <form action={formAction} className="space-y-4">
      {state.message && (
        <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {state.message}
        </p>
      )}

      {/* defaultValue (not value): the browser owns the field, and the action refills it on error */}
      <Input
        id="title"
        name="title"
        type="text"
        label="Title"
        placeholder="Concert"
        defaultValue={state.values?.title}
        error={state.errors?.title}
        required
      />
      <Input
        id="price"
        name="price"
        type="number"
        label="Price"
        placeholder="0.00"
        min="0.01"
        step="0.01"
        defaultValue={state.values?.price}
        error={state.errors?.price}
        required
      />

      <div className="flex gap-3 pt-2">
        <Link
          href="/"
          className="flex h-10 w-full items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium transition-colors hover:bg-border/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Back
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Creating..." : "Create ticket"}
        </Button>
      </div>
    </form>
  );
}
