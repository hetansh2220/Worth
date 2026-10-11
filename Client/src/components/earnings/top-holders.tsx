import { Leaderboard, type LeaderboardEntry } from "@/components/earnings/leaderboard";
import type { EarningsEntry } from "@/api/earnings";

export function TopHolders({ holders }: { holders: EarningsEntry[] }) {
  return <Leaderboard title="Top Holders" amountLabel="Holdings" entries={holders as LeaderboardEntry[]} />;
}
