import axios from "axios";

/** Shared HTTP client. Requests go to /api on the same host, through the gateway. */
export const api = axios.create({ baseURL: "/api", timeout: 10_000 });

/** The body every service sends back when a request fails. */
export type ApiErrorBody = {
  message: string;
  errors?: { field?: string; message: string }[];
};
