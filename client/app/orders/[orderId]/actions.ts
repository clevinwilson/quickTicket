"use server";

import axios from "axios";
import { revalidatePath } from "next/cache";

import { api } from "@/lib/api-client";

export type PayResult = { success: true } | { success: false; error: string };

// Runs on the server: sends the Stripe payment method id (pm_...) to the payments service.
// The card number never reaches this code.
export async function payOrderAction(orderId: string, paymentMethodId: string): Promise<PayResult> {
  try {
    await api.post("/api/payments", { orderId, paymentMethodId });
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const data = err.response?.data as { message?: string } | undefined;
      return { success: false, error: data?.message ?? "Payment failed. Please try again." };
    }
    return { success: false, error: "Payment failed. Please try again." };
  }

  revalidatePath(`/orders/${orderId}`);
  return { success: true };
}
