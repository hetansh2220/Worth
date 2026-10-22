import { apiFetch } from "@/lib/api-client";

export function launchCreatorToken(token: string, input?: { name?: string; symbol?: string; description?: string; imageUrl?: string }) {
  return apiFetch<{ success: true; token: string }>("/creator-tokens/me/launch", { method: "POST", body: JSON.stringify(input ?? {}) }, token);
}

export function settleCreatorTradingFees(token: string, creatorUsername: string) {
  return apiFetch<{
    success: true;
    settled: boolean;
    creatorWallet: string;
    worthAdminWallet: string;
    creatorQuoteAmount: string;
    worthQuoteAmount: string;
    creatorSignature: string | null;
    worthSignature: string | null;
  }>("/creator-tokens/fees/settle", {
    method: "POST",
    body: JSON.stringify({ creatorUsername }),
  }, token);
}
