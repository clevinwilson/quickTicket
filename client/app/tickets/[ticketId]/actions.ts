"use server";

import axios from "axios";
import { redirect } from "next/navigation";

import { createOrder } from "@/lib/orders-api";

// Runs on the server (see the client pod's log): creates the order, logs what the API
// returned, then opens the order page.
export async function purchaseTicketAction(ticketId: string): Promise<void> {
  let orderId: string;

  try {
    const res = await createOrder(ticketId);
    console.log("Order API response:", res.status, JSON.stringify(res.data, null, 2));
    orderId = res.data.data.order.id;   // axios puts the body in .data, and the API wraps it in { data }
  } catch (err) {
    if (axios.isAxiosError(err)) {
      console.log("Order API error:", err.response?.status, JSON.stringify(err.response?.data, null, 2));
    } else {
      console.log("Order request failed:", err);
    }
    return;   // stay on the ticket page when the order could not be created
  }

  // OUTSIDE the try: redirect works by throwing, and the catch above would swallow it
  redirect(`/orders/${orderId}`);
}
