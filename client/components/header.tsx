import Link from "next/link";
import { Suspense } from "react";

import { getSessionUser } from "@/lib/current-user";
import { SignoutButton } from "./signout-button";

async function UserMenu() {
  const user = await getSessionUser();

  if (user) {
    return (
      <>
        <Link href="/orders" className="text-sm font-medium hover:text-primary">
          My tickets
        </Link>
        <span className="hidden text-sm text-muted sm:inline">{user.email}</span>
        <SignoutButton />
      </>
    );
  }

  return (
    <>
      <Link href="/auth/signin" className="text-sm font-medium hover:text-primary">
        Sign in
      </Link>
      <Link
        href="/auth/signup"
        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
      >
        Sign up
      </Link>
    </>
  );
}

export default function Header() {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Quick<span className="text-primary">Ticket</span>
        </Link>
        <nav className="flex h-10 items-center gap-4">
          <Suspense fallback={null}>
            <UserMenu />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
