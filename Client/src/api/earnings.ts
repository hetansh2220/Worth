import { apiFetch } from "@/lib/api-client";

export type EarningsEntry = {
  name: string;
  initials: string;
  wallet: string;
  amount: number;
};

export type EarningsData = {
  totalEarnings: number;
  todayEarnings: number;
  periods: Array<{ value: string; label: string; data: Array<{ period: string; amount: number }> }>;
  tokenPrice: number;
  holderCount: number;
  marketCap: number;
  supply: number;
  token: string | null;
  poolAddress: string | null;
  dmCount: number;
  totalTradingVolume: number;
  totalMinuteVolume: number;
  profileViews: number;
  referrals: number;
  averageRating: number;
  reviewCount: number;
  holders: EarningsEntry[];
  spenders: EarningsEntry[];
};

export function getMyEarnings(token: string) {
  return apiFetch<{ success: true; earnings: EarningsData }>("/users/me/earnings", {}, token);
}
