"use client";

import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

// Must be rendered inside the <form>: useFormStatus reads the state of its parent form.
export function PurchaseButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending ? "Processing..." : disabled ? "Reserved" : "Purchase"}
    </Button>
  );
}
