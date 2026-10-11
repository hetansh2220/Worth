import { apiFetch } from "@/lib/api-client";

export type PortfolioHolding = {
  mint: string;
  name: string;
  symbol: string;
  image: string;
  amount: number;
  decimals: number;
  price: number;
  value: number;
  username: string | null;
};

export type Portfolio = {
  walletAddress: string;
  solBalance: number;
  totalValue: number;
  holdings: PortfolioHolding[];
  timestamp: number;
};

export function getPortfolio(token: string) {
  return apiFetch<{ success: true } & Portfolio>(`/users/me/portfolio?t=${Date.now()}`, { cache: "no-store" }, token);
}
