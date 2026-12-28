"use server";

import axios from "axios";
import { redirect } from "next/navigation";

import type { ApiErrorBody } from "@/lib/api-client";
import { createTicket } from "@/lib/tickets-api";
import { revalidatePath } from "next/cache";

export type FormState = {
  message?: string;                       // general error
  errors?: Record<string, string>;        // per-field errors
  values?: { title: string; price: string }; // what the user typed, to refill the form
};

export async function createTicketAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const title = String(formData.get("title") ?? "");
  const price = String(formData.get("price") ?? "");

  try {
    await createTicket({ title, price: Number(price) });   // form values are strings: convert
  } catch (err) {
    const body = axios.isAxiosError<ApiErrorBody>(err) ? err.response?.data : undefined;
    const errors = Object.fromEntries(
      (body?.errors ?? []).filter((e) => e.field).map((e) => [e.field!, e.message])
    );
    return {
      message: Object.keys(errors).length ? undefined : (body?.message ?? "Something went wrong."),
      errors,
      values: { title, price },
    };
  }

  revalidatePath("/");
  redirect("/");   // OUTSIDE the try: redirect works by throwing, and catch would swallow it
}