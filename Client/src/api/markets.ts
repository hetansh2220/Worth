import { apiFetch } from "@/lib/api-client";

export type MarketType = "dm" | "group";
export type PaymentType = "usdc" | "token";
export type AccessRule = "fixed" | "holders" | "minutes";
export type CreateMarketInput = { marketType: MarketType; paymentType: PaymentType; accessRule: AccessRule; priceAmount?: number };
export type Market = { id: string; marketType: MarketType; paymentType: PaymentType; accessRule: AccessRule; priceAmount: string | null; createdAt: string; updatedAt: string; user?: { id: string; username: string; displayName: string; avatar: string; bio: string; token: string | null; xConnected: boolean | null; xUsername: string | null } };

export function createMarket(input: CreateMarketInput, token: string) {
  return apiFetch<{ success: true; market: Market }>("/markets", { method: "POST", body: JSON.stringify(input) }, token);
}

export function getMyMarkets(token: string) {
  return apiFetch<{ success: true; markets: Market[] }>("/markets/me", {}, token);
}

export function getMyMarket(marketType: MarketType, token: string) {
  return apiFetch<{ success: true; market: Market }>(`/markets/me?marketType=${marketType}`, {}, token);
}

export function getMarket(id: string) {
  return apiFetch<{ success: true; market: Market }>(`/markets/${id}`);
}

export function getMarkets(params?: { marketType?: MarketType; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.marketType) query.set("marketType", params.marketType);
  if (params?.limit) query.set("limit", String(params.limit));
  return apiFetch<{ success: true; markets: Market[]; nextCursor: string | null }>(`/markets${query.size ? `?${query}` : ""}`);
}

export function updateMarket(input: CreateMarketInput, token: string) {
  return apiFetch<{ success: true; market: Market }>("/markets/me", { method: "PATCH", body: JSON.stringify(input) }, token);
}
