import { apiFetch } from "@/lib/api-client";

export function prepareSwap(token: string, input: { creatorUsername: string; side: "buy" | "sell"; amountIn: string; minimumAmountOut: string }) {
  return apiFetch<{ success: true; transaction: string; side: "buy" | "sell" }>("/creator-tokens/swap/prepare", { method: "POST", body: JSON.stringify(input) }, token);
}

export function submitSwap(token: string, signedTransaction: string) {
  return apiFetch<{ success: true; signature: string }>("/creator-tokens/swap/submit", { method: "POST", body: JSON.stringify({ signedTransaction }) }, token);
}
