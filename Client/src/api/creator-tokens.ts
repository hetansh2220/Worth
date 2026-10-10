import { apiFetch } from "@/lib/api-client";

export function launchCreatorToken(token: string, input?: { name?: string; symbol?: string; description?: string; imageUrl?: string }) {
  return apiFetch<{ success: true; token: string }>("/creator-tokens/me/launch", { method: "POST", body: JSON.stringify(input ?? {}) }, token);
}
