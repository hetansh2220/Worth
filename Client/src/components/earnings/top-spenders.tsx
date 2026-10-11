import { Leaderboard, type LeaderboardEntry } from "@/components/earnings/leaderboard";
import type { EarningsEntry } from "@/api/earnings";

export function TopSpenders({ spenders, loading }: { spenders: EarningsEntry[]; loading: boolean }) {
  return <Leaderboard title="Top Spenders" amountLabel="Total spent" entries={spenders as LeaderboardEntry[]} loading={loading} />;
}
