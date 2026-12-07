"use client";

import { useRouter } from "next/navigation";
import type { SubmitEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRequest } from "@/hooks/use-request";
import { signup } from "@/lib/auth-api";

export function SignupForm() {
  const router = useRouter();
  const { run, pending, error, fieldError } = useRequest(signup);

  const emailError = fieldError("email");
  const passwordError = fieldError("password");
  // Show the general message only when no field explains the failure.
  const formError = emailError || passwordError ? undefined : error?.message;

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

    const res = await run({
      email: String(data.get("email")),
      password: String(data.get("password")),
    });

    if (res) {
      router.push("/");
      router.refresh(); // updates the header
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="space-y-4">
      {formError && (
        <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      )}
      <Input
        id="email"
        name="email"
        type="email"
        label="Email"
        placeholder="you@example.com"
        autoComplete="email"
        error={emailError}
        required
      />
      <Input
        id="password"
        name="password"
        type="password"
        label="Password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={passwordError && `Password ${passwordError}`}
        minLength={8}
        maxLength={128}
        required
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Creating account..." : "Sign up"}
      </Button>
    </form>
  );
}
