import type { Order } from "@/types/order";
import { api } from "./api-client";

export const createOrder = (ticketId: string) =>
  api.post<{ data: { order: Order } }>("/api/orders", { ticketId });

export const getOrder = (id: string) =>
  api.get<{ data: { order: Order } }>(`/api/orders/${id}`, {
    validateStatus: (s) => s === 200 || s === 400 || s === 401 || s === 403 || s === 404,
  });

export const getOrders = () =>
  api.get<{ data: { orders: Order[] } }>("/api/orders", {
    validateStatus: (s) => s === 200 || s === 401,   // 401 is expected when signed out
  });
