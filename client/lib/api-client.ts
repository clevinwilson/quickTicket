import axios from "axios";

export const api = axios.create({ timeout: 10_000 });

// Runs before every request and picks the right settings.
api.interceptors.request.use(async (config) => {
  if (typeof window === "undefined") {
    console.log("Server-side request to:", config.url);
    // Server: go through Envoy inside the cluster
    const { headers } = await import("next/headers");
    const incoming = await headers();

    config.baseURL = process.env.GATEWAY_URL;
    config.headers.set("Host", process.env.GATEWAY_HOST);

    const cookie = (incoming.get("cookie") ?? "").replaceAll("%3D", "=");
    config.headers.set("cookie", cookie);
  } else {
    console.log("Client-side request to:", config.url);
    // Browser: same host, and cookies are sent automatically
    config.baseURL = "/";
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window === "undefined") {
      console.error("API error:", error.config?.url, error.response?.status ?? error.message);
    }
    return Promise.reject(error);
  },
);

export type ApiErrorBody = {
  message: string;
  errors?: { field?: string; message: string }[];
};