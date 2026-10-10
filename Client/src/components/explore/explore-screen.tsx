"use client";

import { useEffect, useState } from "react";
import { MegaphoneIcon } from "@phosphor-icons/react/dist/ssr";
import { ExploreSection, type ExploreProfile } from "@/components/explore/explore-section";
import { getMarkets, type Market } from "@/api/markets";

function toProfile(market: Market): ExploreProfile {
  const user = market.user!;
  return { username: user.username, name: user.displayName, bio: user.bio, imageSrc: user.avatar, minutePrice: Number(market.priceAmount ?? 0), change24h: 0 };
}

export function ExploreScreen() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { void getMarkets({ limit: 100 }).then((result) => setMarkets(result.markets)).catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load profiles.")).finally(() => setLoading(false)); }, []);
  const profiles = Array.from(new Map(markets.filter((market) => market.user).map(toProfile).map((profile) => [profile.username, profile])).values());
  return (
    <main className="w-full min-w-0 space-y-10 p-4 sm:p-6">
      {(loading || error || !profiles.length) && <p className="text-sm text-muted-foreground">{loading ? "Loading real creator profiles…" : error || "Creators will appear here after they create a market."}</p>}
      {!!profiles.length && <ExploreSection id="creators" title="Creators" description="Connect with creators and community builders" icon={<MegaphoneIcon size={26} />} profiles={profiles} />}
    </main>
  );
}
