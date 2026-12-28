import { Ticket } from "@/types/ticket";
import { api } from "./api-client";

export type NewTicket = { title: string; price: number };
export const createTicket = (body: NewTicket) => api.post("/api/tickets", body);

export const getTickets = () =>
  api.get<{ data: { tickets: Ticket[] } }>("/api/tickets", {
    validateStatus: (status) => status === 200 || status === 401,   // 401 is expected when signed out
  });

export const getTicket = (id: string) =>
  api.get<{ data: { ticket: Ticket } }>(`/api/tickets/${id}`, {
    validateStatus: (s) => s === 200 || s === 400 || s === 401 || s === 404,
  });

export const getOrderedTickets = () =>
  api.get<{ data: { tickets:  Ticket[] } }>(`/api/tickets`, {
    validateStatus: (s) => s === 200 || s === 400 || s === 401 || s === 404,
  });