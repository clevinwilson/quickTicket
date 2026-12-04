import { useState } from "react";
import axios from "axios";

import type { ApiErrorBody } from "@/lib/api-client";

const fallbackError: ApiErrorBody = { message: "Something went wrong. Please try again." };

/** Tracks the loading and error state of an API function. */
export function useRequest<TArgs, TResult>(request: (args: TArgs) => Promise<TResult>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiErrorBody | null>(null);

  /** Resolves to the response, or undefined if the request failed. */
  async function run(args: TArgs) {
    setPending(true);
    setError(null);

    try {
      return await request(args);
    } catch (err) {
      const body = axios.isAxiosError<ApiErrorBody>(err) ? err.response?.data : undefined;
      // A gateway error has no JSON body, so fall back to a generic message.
      setError(body?.message ? body : fallbackError);
    } finally {
      setPending(false);
    }
  }

  const fieldError = (name: string) => error?.errors?.find((e) => e.field === name)?.message;

  return { run, pending, error, fieldError };
}
