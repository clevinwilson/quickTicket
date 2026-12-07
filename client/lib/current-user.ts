import "server-only";

import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { getCurrentUser } from "@/lib/auth-api";
import type { User } from "@/types/user";

/**
 * The signed-in user, or null. Any Server Component can call this:
 * cache() makes all callers in one render share a single API request.
 * It reads the request cookie, so call it inside <Suspense>.
 */
export const getSessionUser = cache(async (): Promise<User | null> => {
  // Wait for a real request, so nothing calls the API during the build.
  await connection();

  try {
    const res = await getCurrentUser();
    return res.status === 200 ? res.data.data.currentUser : null;
  } catch (error) {
    // Let Next.js handle its own errors, such as the ones thrown while prerendering.
    unstable_rethrow(error);
    // An auth outage should not take down every page.
    return null;
  }
});
