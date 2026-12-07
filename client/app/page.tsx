import Link from "next/link";
import { Suspense } from "react";

import { getSessionUser } from "@/lib/current-user";

async function CurrentUser() {
  const user = await getSessionUser();

  if (user) {
    return <p className="text-muted">Signed in as {user.email}</p>;
  }

  return (
    <p className="text-muted">
      You are not signed in.{" "}
      <Link href="/auth/signup" className="font-medium text-primary hover:underline">
        Sign up
      </Link>
    </p>
  );
}

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Welcome to QuickTicket</h1>
      {/* The user depends on the request cookie, so it loads inside Suspense. */}
      <Suspense fallback={<p className="text-muted">Loading...</p>}>
        <CurrentUser />
      </Suspense>
    </main>
  );
}
