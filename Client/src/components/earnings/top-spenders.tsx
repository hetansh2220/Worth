import { Leaderboard, type LeaderboardEntry } from "@/components/earnings/leaderboard";
import type { EarningsEntry } from "@/api/earnings";

export function TopSpenders({ spenders }: { spenders: EarningsEntry[] }) {
  return <Leaderboard title="Top Spenders" amountLabel="Total spent" entries={spenders as LeaderboardEntry[]} />;
}
