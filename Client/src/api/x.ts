import { apiFetch } from "@/lib/api-client";

export function startXConnection(token: string) {
  return apiFetch<{ success: true; url: string }>("/users/x/start", {}, token);
}
