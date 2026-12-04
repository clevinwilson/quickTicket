import { api } from "./api-client";

export type Credentials = { email: string; password: string };

export const signup = (body: Credentials) => api.post("/users/signup", body);
