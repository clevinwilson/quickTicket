import { api } from "./api-client";

export type Credentials = { email: string; password: string };

export const signup = (body: Credentials) => api.post("/api/users/signup", body);

export const getCurrentUser = () =>
  api.get("/api/users/currentuser", {
    validateStatus: (status) => status === 200 || status === 401,
  });