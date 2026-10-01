"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
    BadgeCheck,
    BarChart3,
    Sparkles,
    Wallet,
} from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { useCurrentUser } from "@/hooks/users/use-current-user";
import { PageSpinner } from "@/components/layout/page-spinner";
import { Button } from "@/components/ui/button";
import { WorthChart } from "@/components/charts/worth-chart";
import { getMockHistoricalData, type ChartTimeframe } from "@/data/chart-data";
import { creators, getCreatorByUsername } from "@/data/creators";

type DiscoverCategory = "all" | "ai" | "design" | "investing";

const recentActivity = [
    {
        title: "You followed Mira Okonkwo",
        time: "2h ago",
    },
    {
        title: "You viewed Dev Raman",
        time: "5h ago",
    },
    {
        title: "You saved Sol Vega",
        time: "Yesterday",
    },
];

export default function PortfolioPage() {
    const router = useRouter();
    const { ready, authenticated } = usePrivy();
    const currentUserQuery = useCurrentUser();
    const [timeframe, setTimeframe] = useState<ChartTimeframe>("1D");
    const [selectedCategory, setSelectedCategory] = useState<DiscoverCategory>("all");

    useEffect(() => {
        if (ready && !authenticated) {
            router.replace("/");
        }
    }, [authenticated, ready, router]);

    const username = currentUserQuery.data?.user?.username;
    const userCreator = username ? getCreatorByUsername(username) : null;
    const numericUserPrice = userCreator
        ? parseFloat(userCreator.price.replace(/[^0-9.]/g, "")) || 0
        : 0;

    const userChartIdentifier = username
        ? `user_${username}`
        : "me_worth_history";
    const chartData = useMemo(() => {
        return getMockHistoricalData(
            userChartIdentifier,
            timeframe,
            numericUserPrice,
            userCreator?.change ?? 0,
        );
    }, [userChartIdentifier, timeframe, numericUserPrice, userCreator]);

    const chartTitle = userCreator
        ? `${userCreator.name}'s WORTH`
        : username
          ? `@${username}'s WORTH`
          : "My WORTH";

    const displayPrice = userCreator ? userCreator.price : "$0.00";
    const displayChange = userCreator
        ? `${userCreator.change >= 0 ? "+" : ""}${userCreator.change.toFixed(2)}%`
        : "0.00%";

    // Filter discover creators based on selected category
    const filteredDiscoverCreators = useMemo(() => {
        if (selectedCategory === "all") {
            return creators.slice(0, 4);
        }
        if (selectedCategory === "ai") {
            return creators
                .filter(
                    (c) =>
                        c.category?.toLowerCase().includes("ai") ||
                        c.category?.toLowerCase().includes("engineering") ||
                        c.category?.toLowerCase().includes("tech"),
                )
                .slice(0, 4);
        }
        if (selectedCategory === "design") {
            return creators
                .filter((c) => c.category?.toLowerCase().includes("design"))
                .slice(0, 4);
        }
        if (selectedCategory === "investing") {
            return creators
                .filter((c) => c.category?.toLowerCase().includes("investing"))
                .slice(0, 4);
        }
        return creators.slice(0, 4);
    }, [selectedCategory]);

    if (ready && !authenticated) {
        return <PageSpinner label="Redirecting" />;
    }

    return (
        <main>
            <div className="mx-auto max-w-[1500px] space-y-4 p-4 sm:space-y-6 sm:p-6 lg:p-7">
                {/* 1. DISCOVER CREATORS SECTION */}
                <section className="rounded-2xl border border-border bg-[#0D0D0F] p-4 sm:p-5 shadow-lg">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-8 items-center justify-center rounded-lg border border-border bg-[#151518] text-primary">
                                <Sparkles className="size-4" />
                            </div>
                            <div>
                                <h2 className="text-sm font-semibold text-[#F5F7FA]">
                                    Discover Creators
                                </h2>
                                <p className="text-[11px] text-[#8B9099]">
                                    Access time and explore minute valuations from top talent
                                </p>
                            </div>
                        </div>

                        {/* Category filter pills */}
                        <div className="flex max-w-full items-center gap-1 self-start overflow-x-auto rounded-xl border border-border bg-[#151518] p-1 sm:gap-1.5 sm:self-center">
                            {(
                                [
                                    { id: "all", label: "All" },
                                    { id: "ai", label: "AI & Tech" },
                                    { id: "design", label: "Design" },
                                    { id: "investing", label: "Investing" },
                                ] as const
                            ).map((cat) => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => setSelectedCategory(cat.id)}
                                    className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                                        selectedCategory === cat.id
                                            ? "bg-[#24262B] text-[#F5F7FA]"
                                            : "text-[#8B9099] hover:text-[#F5F7FA]"
                                    }`}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Creator Cards Grid (4 in a row) */}
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5 xl:grid-cols-4">
                        {filteredDiscoverCreators.map((creator) => {
                            const cleanUsername = creator.username.replace(/^@/, "");
                            const isPos = creator.change >= 0;
                            return (
                                <div
                                    key={creator.username}
                                    className="flex flex-col justify-between rounded-xl border border-border bg-[#121316] p-3.5"
                                >
                                    <div>
                                        {/* Top row: Avatar, Name, Verified, Username */}
                                        <div className="flex items-center gap-2.5">
                                            <img
                                                src={creator.image}
                                                alt={creator.name}
                                                className="size-9 rounded-lg object-cover"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1">
                                                    <p className="truncate text-xs font-semibold text-[#F5F7FA]">
                                                        {creator.name}
                                                    </p>
                                                    <BadgeCheck className="size-3.5 shrink-0 text-primary" />
                                                </div>
                                                <p className="truncate text-[11px] text-[#8B9099]">
                                                    @{cleanUsername}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Middle: Short Description */}
                                        <p className="mt-2.5 line-clamp-2 min-h-[32px] text-[11px] leading-relaxed text-[#8B9099]">
                                            {creator.description}
                                        </p>
                                    </div>

                                    {/* Bottom row: Price, Change %, and Access button */}
                                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-border pt-3">
                                        <div className="flex min-w-0 items-baseline gap-1">
                                            <span className="text-xs font-semibold text-[#F5F7FA]">
                                                {creator.price}
                                            </span>
                                            <span className="text-[10px] text-[#8B9099]">
                                                /min
                                            </span>
                                            <span
                                                className={`ml-1 text-[10px] font-medium ${
                                                    isPos
                                                        ? "text-[#22C55E]"
                                                        : "text-[#EF4444]"
                                                }`}
                                            >
                                                {isPos ? "+" : ""}
                                                {creator.change.toFixed(1)}%
                                            </span>
                                        </div>

                                        <Button
                                            size="xs"
                                            className="h-7 px-3 text-xs font-semibold"
                                            onClick={() =>
                                                router.push(`/creator/${cleanUsername}`)
                                            }
                                        >
                                            Access
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* 2. MAIN PORTFOLIO CONTENT (Valuation Chart & Activity + Side Panels) */}
                <div className="grid gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
                    <section className="min-w-0 space-y-4 sm:space-y-5">
                        {/* Valuation Summary & Worth Chart */}
                        <div className="rounded-2xl border border-border bg-[#0D0D0F] p-4 sm:p-5 shadow-lg">
                            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-[#8B9099]">
                                            {chartTitle}
                                        </span>
                                        <span
                                            className={`text-[11px] font-medium ${
                                                userCreator
                                                    ? userCreator.change >= 0
                                                        ? "text-[#22C55E]"
                                                        : "text-[#EF4444]"
                                                    : "text-[#8B9099]"
                                            }`}
                                        >
                                            {displayChange}
                                        </span>
                                    </div>
                                    <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[#F5F7FA] sm:text-3xl">
                                        {displayPrice}
                                        <span className="ml-1.5 text-xs font-normal text-[#8B9099]">
                                            /min
                                        </span>
                                    </h1>
                                </div>

                                <div className="flex items-center self-start rounded-xl border border-border bg-[#151518] p-1 sm:self-center">
                                    {(
                                        [
                                            "1D",
                                            "1W",
                                            "1M",
                                            "1Y",
                                        ] as ChartTimeframe[]
                                    ).map((period) => (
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
                                referencePrice={
                                    numericUserPrice > 0
                                        ? numericUserPrice
                                        : undefined
                                }
                                timeframe={timeframe}
                            />
                        </div>

                        {/* Recent Activity */}
                        <section className="rounded-2xl border border-border bg-[#0D0D0F] p-4 sm:p-5 shadow-lg">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-sm font-semibold text-[#F5F7FA]">
                                        Recent activity
                                    </h2>
                                    <p className="mt-0.5 text-xs text-[#8B9099]">
                                        Your latest interactions on WORTH
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="text-xs font-medium text-primary transition-colors hover:text-[#F5F7FA]"
                                >
                                    View all
                                </button>
                            </div>

                            <div className="mt-3.5 space-y-2">
                                {recentActivity.map((activity) => (
                                    <div
                                        key={activity.title}
                                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-[#121316] px-3.5 py-2.5"
                                    >
                                        <p className="text-xs text-[#F5F7FA]">
                                            {activity.title}
                                        </p>
                                        <span className="shrink-0 text-[11px] text-[#8B9099]">
                                            {activity.time}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </section>

                    {/* SIDE PANELS (Holdings, Watchlist) */}
                    <aside className="space-y-4 sm:space-y-5">
                        <section className="rounded-2xl border border-border bg-[#0D0D0F] p-4 sm:p-5 shadow-lg">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-[#F5F7FA]">
                                    My holdings
                                </h2>
                                <Wallet className="size-4 text-[#8B9099]" />
                            </div>

                            <div className="flex min-h-[140px] flex-col items-center justify-center text-center">
                                <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-[#151518]">
                                    <Wallet className="size-4 text-[#8B9099]" />
                                </div>

                                <p className="mt-3 text-xs font-semibold text-[#F5F7FA]">
                                    No time shares owned yet
                                </p>

                                <p className="mt-1 max-w-[220px] text-[11px] leading-4 text-[#8B9099]">
                                    Access creator minutes above to start building your portfolio.
                                </p>
                            </div>
                        </section>

                        <section className="rounded-2xl border border-border bg-[#0D0D0F] p-4 sm:p-5 shadow-lg">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-[#F5F7FA]">
                                    Watchlist
                                </h2>
                                <BarChart3 className="size-4 text-[#8B9099]" />
                            </div>

                            <div className="flex min-h-[130px] flex-col items-center justify-center text-center">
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
                    </aside>
                </div>
            </div>
        </main>
    );
}
