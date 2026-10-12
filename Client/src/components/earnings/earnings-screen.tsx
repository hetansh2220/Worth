"use client";

import { useEffect, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { getMyEarnings, type EarningsData } from "@/api/earnings";
import { EarningsChart } from "@/components/earnings/earnings-chart";
import { EarningsAnalytics } from "@/components/earnings/earnings-analytics";
import { TopHolders } from "@/components/earnings/top-holders";
import { TopSpenders } from "@/components/earnings/top-spenders";
import { useCurrentUser } from "@/hooks/users";

const EARNINGS_CACHE_KEY = "worth:earnings-cache";

export function EarningsScreen() {
  const { getAccessToken } = usePrivy();
  const { user } = useCurrentUser();
  const [earnings, setEarnings] = useState<EarningsData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    try {
      const cached = sessionStorage.getItem(EARNINGS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as { earnings?: EarningsData };
        if (parsed.earnings) setEarnings(parsed.earnings);
      }
    } catch {
      sessionStorage.removeItem(EARNINGS_CACHE_KEY);
    }

    async function load() {
      try {
        const token = await getAccessToken();
        if (!token) throw new Error("Authentication required");
        const result = await getMyEarnings(token);
        if (!cancelled) {
          setEarnings(result.earnings);
          sessionStorage.setItem(EARNINGS_CACHE_KEY, JSON.stringify({ earnings: result.earnings }));
          setError("");
        }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Could not load earnings");
      }
    }
    void load();
    const interval = window.setInterval(load, 15000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [getAccessToken]);

  if (!earnings && error) return <main className="p-4 text-sm text-muted-foreground">{error}</main>;

  const loading = !earnings;

  return (
    <main className="grid items-start gap-4 p-4 lg:grid-cols-3">
      <h1 className="sr-only">Earnings</h1>
      <div className="min-w-0 space-y-8 lg:col-span-2">
        <EarningsChart data={earnings} loading={loading} />
        <EarningsAnalytics data={earnings} loading={loading} username={user?.username} />
      </div>
      <div className="min-w-0 space-y-4">
        <TopHolders holders={earnings?.holders ?? []} loading={loading} />
        <TopSpenders spenders={earnings?.spenders ?? []} loading={loading} />
      </div>
    </main>
  );
}
