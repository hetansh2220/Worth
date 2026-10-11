import { Leaderboard, type LeaderboardEntry } from "@/components/earnings/leaderboard";
import type { EarningsEntry } from "@/api/earnings";

export function TopHolders({ holders, loading }: { holders: EarningsEntry[]; loading: boolean }) {
  return <Leaderboard title="Top Holders" amountLabel="Holdings" entries={holders as LeaderboardEntry[]} loading={loading} />;
}
