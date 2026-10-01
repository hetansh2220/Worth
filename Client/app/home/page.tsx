"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Flame, Plus, Wallet } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";

import { WorthChart } from "@/components/charts/worth-chart";
import { CreatorCard } from "@/components/explore/creator-card";
import { TrendingRow } from "@/components/home/trending-row";
import { PageSpinner } from "@/components/layout/page-spinner";
import { buttonVariants } from "@/components/ui/button";
import { getMockHistoricalData, type ChartTimeframe } from "@/data/chart-data";
import { creators } from "@/data/creators";
import { useCurrentUser } from "@/hooks/users/use-current-user";

// Holdings aren't wired to the chain yet, so the portfolio starts empty.
const PORTFOLIO_VALUE = 0;

export default function HomePage() {
    const router = useRouter();
    const { ready, authenticated } = usePrivy();
    const currentUserQuery = useCurrentUser();
    const [timeframe, setTimeframe] = useState<ChartTimeframe>("1D");

    useEffect(() => {
        if (ready && !authenticated) {
            router.replace("/");
        }
    }, [authenticated, ready, router]);

    const username = currentUserQuery.data?.user?.username;
    // Reuse the mock helper for the time axis only; an empty portfolio is a flat line at its value.
    const chartData = useMemo(
        () =>
            getMockHistoricalData(`portfolio_${username ?? "me"}`, timeframe).map((candle) => ({
                ...candle,
                open: PORTFOLIO_VALUE,
                high: PORTFOLIO_VALUE,
                low: PORTFOLIO_VALUE,
                close: PORTFOLIO_VALUE,
                volume: 0,
            })),
        [username, timeframe],
    );

    const trendingCreators = useMemo(
        () => [...creators].sort((a, b) => b.change - a.change),
        [],
    );

    if (ready && !authenticated) {
        return <PageSpinner label="Redirecting" />;
    }

    return (
        <main>
            {/* Below xl everything stacks with Create market first; on xl it tops the right column.
                On xl the grid fills the viewport and the portfolio chart absorbs the spare height. */}
            <div className="mx-auto grid max-w-[1600px] gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 xl:min-h-[calc(100dvh-var(--shell-header-height))] xl:grid-cols-[minmax(0,1fr)_340px] xl:grid-rows-[auto_1fr]">
                <Link
                    href="/market"
                    className={buttonVariants({
                        className: "h-11 w-full text-sm font-semibold xl:col-start-2 xl:row-start-1",
                    })}
                >
                    <Plus className="mr-1.5 size-4" />
                    Create market
                </Link>

                {/* LEFT: portfolio chart + trending creators */}
                <div className="flex min-w-0 flex-col gap-8 xl:col-start-1 xl:row-span-2 xl:row-start-1">
                    <section className="flex flex-col xl:min-h-0 xl:flex-1">
                        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                                <h2 className="text-sm font-semibold text-[#F5F7FA]">My portfolio</h2>
                                <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-[#F5F7FA]">
                                    ${PORTFOLIO_VALUE.toFixed(2)}
                                </p>
                            </div>

                            <div className="flex items-center self-start rounded-xl border border-border bg-[#151518] p-1">
                                {(["1D", "1W", "1M", "1Y"] as ChartTimeframe[]).map((period) => (
                                    <button
                                        key={period}
                                        type="button"
                                        onClick={() => setTimeframe(period)}
                                        className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                            timeframe === period
                                                ? "bg-[#24262B] text-[#F5F7FA]"
                                                : "text-[#8B9099] hover:text-[#F5F7FA]"
                                        }`}
                                    >
                                        {period}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <WorthChart
                            data={chartData}
                            compact={true}
                            showVolume={false}
                            timeframe={timeframe}
                            fillHeight
                            className="h-[170px] sm:h-[220px] xl:h-auto xl:min-h-[220px] xl:flex-1"
                        />
                    </section>

                    <TrendingRow
                        title="Trending creators"
                        icon={
                            <div className="flex size-8 items-center justify-center rounded-lg bg-orange-500/10 text-orange-400">
                                <Flame className="size-4" />
                            </div>
                        }
                    >
                        {trendingCreators.map((creator) => (
                            <CreatorCard
                                key={creator.username}
                                {...creator}
                                size="compact"
                                className="w-[220px] shrink-0 sm:w-[232px]"
                            />
                        ))}
                    </TrendingRow>
                </div>

                {/* RIGHT: holdings, watchlist (on xl they stretch to match the left column) */}
                <aside className="xl:col-start-2 xl:row-start-2">
                    <div className="grid gap-4 sm:grid-cols-2 xl:h-full xl:grid-cols-1 xl:grid-rows-2 xl:gap-5">
                        <section className="flex flex-col rounded-2xl surface-rim p-4 sm:p-5">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-[#F5F7FA]">My holdings</h2>
                                <Wallet className="size-4 text-[#8B9099]" />
                            </div>
                            <div className="flex min-h-[160px] flex-1 flex-col items-center justify-center text-center">
                                <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-[#151518]">
                                    <Wallet className="size-4 text-[#8B9099]" />
                                </div>
                                <p className="mt-3 text-xs font-semibold text-[#F5F7FA]">
                                    No time shares owned yet
                                </p>
                                <p className="mt-1 max-w-[220px] text-[11px] leading-4 text-[#8B9099]">
                                    Buy creator minutes to start building your portfolio.
                                </p>
                            </div>
                        </section>

                        <section className="flex flex-col rounded-2xl surface-rim p-4 sm:p-5">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-[#F5F7FA]">Watchlist</h2>
                                <BarChart3 className="size-4 text-[#8B9099]" />
                            </div>
                            <div className="flex min-h-[160px] flex-1 flex-col items-center justify-center text-center">
                                <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-[#151518]">
                                    <BarChart3 className="size-4 text-[#8B9099]" />
                                </div>
                                <p className="mt-3 text-xs font-semibold text-[#F5F7FA]">
                                    Watchlist is empty
                                </p>
                                <p className="mt-1 max-w-[200px] text-[11px] leading-4 text-[#8B9099]">
                                    Bookmark creators you want to keep an eye on.
                                </p>
                            </div>
                        </section>
                    </div>
                </aside>
            </div>
        </main>
    );
}
