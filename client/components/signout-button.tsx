"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useRequest } from "@/hooks/use-request";
import { signout } from "@/lib/auth-api";

export function SignoutButton() {
  const router = useRouter();
  const { run, pending, error } = useRequest(signout);

  async function handleClick() {
    const res = await run(undefined);
    if (!res) return;

    router.push("/");
    // The layout stays mounted between pages, so re-run the Server Components.
    router.refresh();
  }

  return (
    <>
      {error && (
        <span role="alert" className="text-sm text-danger">
          {error.message}
        </span>
      )}
      <Button type="button" className="w-auto!" onClick={handleClick} disabled={pending}>
        {pending ? "Logging out..." : "Logout"}
      </Button>
    </>
  );
}
