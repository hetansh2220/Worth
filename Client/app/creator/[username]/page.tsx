"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePrivy } from "@privy-io/react-auth";
import {
    BadgeCheck,
    Bookmark,
    Clock,
    Lock,
    MessageSquare,
    ShieldCheck,
    Star,
    TrendingDown,
    TrendingUp,
    Users,
    UserX,
    Wallet,
    X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { getCreatorByUsername } from "@/data/creators";
import { WorthChart } from "@/components/charts/worth-chart";
import { getMockHistoricalData, type ChartTimeframe } from "@/data/chart-data";
import { StatStrip } from "@/components/market/stat-strip";

type TabType = "about" | "market" | "activity" | "reviews";
type TradeSide = "buy" | "sell";

export default function CreatorProfilePage({
    params,
}: {
    params: Promise<{ username: string }>;
}) {
    const resolvedParams = use(params);
    const { ready, authenticated, login } = usePrivy();

    const creator = getCreatorByUsername(resolvedParams.username);

    const [activeTab, setActiveTab] = useState<TabType>("about");
    // Buy is the primary default action; users can switch to Sell at any time.
    const [tradeMode, setTradeMode] = useState<TradeSide | null>("buy");
    // Phones/tablets: the trade form opens in a bottom sheet.
    const [tradeSheetOpen, setTradeSheetOpen] = useState(false);
    const [selectedMinutes, setSelectedMinutes] = useState<number>(15);
    const [customMinutes, setCustomMinutes] = useState<string>("");
    const [isCustom, setIsCustom] = useState<boolean>(false);
    const [isWatchlisted, setIsWatchlisted] = useState<boolean>(false);
    const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
    const [creatorTimeframe, setCreatorTimeframe] = useState<ChartTimeframe>("1D");
    const [mobileTradeBarVisible, setMobileTradeBarVisible] = useState(true);
    const lastScrollY = useRef(0);

    const numericPrice = creator
        ? parseFloat(creator.price.replace(/[^0-9.]/g, "")) || 0
        : 0;
    const creatorChartData = useMemo(() => {
        if (!creator) return [];
        return getMockHistoricalData(
            `creator_${creator.username}`,
            creatorTimeframe,
            numericPrice,
            creator.change
        );
    }, [creator, creatorTimeframe, numericPrice]);

        useEffect(() => {
            const handleScroll = () => {
                const currentScrollY = window.scrollY;

                if (currentScrollY <= 8) {
                    setMobileTradeBarVisible(true);
                } else if (currentScrollY > lastScrollY.current + 4) {
                    setMobileTradeBarVisible(false);
                } else if (currentScrollY < lastScrollY.current - 4) {
                    setMobileTradeBarVisible(true);
                }

                lastScrollY.current = currentScrollY;
            };

            lastScrollY.current = window.scrollY;
            window.addEventListener("scroll", handleScroll, { passive: true });
            return () => window.removeEventListener("scroll", handleScroll);
        }, []);

        if (!creator) {
        const cleanUser = decodeURIComponent(resolvedParams.username).replace(
            /^@/,
            ""
        );
        return (
            <main>
                <div className="mx-auto flex min-h-[calc(100svh-var(--shell-header-height))] max-w-[1400px] flex-col items-center justify-center px-5 text-center">
                    <div className="flex size-16 items-center justify-center rounded-2xl border border-border bg-[#0D0D0F] text-[#8B9099]">
                        <UserX className="size-8" />
                    </div>
                    <h1 className="mt-5 text-2xl font-semibold text-[#F5F7FA]">
                        Creator not found
                    </h1>
                    <p className="mt-2 max-w-sm text-sm text-[#8B9099]">
                        We couldn&apos;t find a creator with the username @
                        {cleanUser}.
                    </p>
                    <Link href="/home" className="mt-6">
                        <Button className="px-6">Back to Creators</Button>
                    </Link>
                </div>
            </main>
        );
    }

    const cleanUsername = creator.username.replace(/^@/, "");
    const isPositive = creator.change >= 0;
    const activeMinutes = isCustom
        ? parseInt(customMinutes, 10) || 0
        : selectedMinutes;
    const totalCost = (numericPrice * activeMinutes).toFixed(2);

    const creatorChartData = getMockHistoricalData(
        `creator_${creator.username}`,
        creatorTimeframe,
        numericPrice,
        creator.change
    );

    const handleRequireAuth = (actionCallback?: () => void) => {
        if (!ready) return;
        if (!authenticated) {
            login();
            return;
        }
        actionCallback?.();
    };

    const handleTradeSubmit = () => {
        handleRequireAuth(() => {
            setNoticeMessage(
                tradeMode !== "sell"
                    ? `Ready to purchase ${activeMinutes} minutes with ${creator.name}. Wallet and contract execution will connect here.`
                    : `Sell orders for ${creator.name} will be processed through the upcoming liquidity pool.`
            );
        });
    };


    const handleToggleWatchlist = () => {
        handleRequireAuth(() => {
            setIsWatchlisted((prev) => !prev);
        });
    };

    const handleAccessClick = (type: "dm" | "group") => {
        handleRequireAuth(() => {
            setNoticeMessage(
                type === "dm"
                    ? `Direct message with ${creator.name} requires active purchased minutes. Purchase minutes from the panel to unlock chat.`
                    : `Group chat access with ${creator.name} requires holding at least 15 active minutes.`
            );
        });
    };

    return (
        <main>

            {noticeMessage ? (
                <div className="sticky top-(--shell-header-height) z-40 border-b border-border bg-[#0D0D0F]/95 px-5 py-3 backdrop-blur-md">
                    <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4">
                        <div className="flex items-center gap-2 text-sm text-primary">
                            <ShieldCheck className="size-4 shrink-0 text-primary" />
                            <span>{noticeMessage}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setNoticeMessage(null)}
                            className="text-[#8B9099] hover:text-[#F5F7FA]"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>
            ) : null}

            <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
                <section>
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
                            <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl border-2 border-border sm:size-24 md:size-28 lg:size-32">
                                <img
                                    src={creator.image}
                                    alt={creator.name}
                                    className="size-full object-cover"
                                />
                            </div>

                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-2xl font-semibold tracking-tight text-[#F5F7FA] sm:text-3xl lg:text-4xl">
                                        {creator.name}
                                    </h1>
                                    <BadgeCheck className="size-6 text-primary" />
                                    {creator.category ? (
                                        <span className="rounded-full border border-border bg-[#151518] px-3 py-0.5 text-xs font-medium text-[#8B9099]">
                                            {creator.category}
                                        </span>
                                    ) : null}
                                </div>

                                <p className="text-sm font-medium text-[#8B9099]">
                                    @{cleanUsername}
                                </p>

                                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                                    <div className="flex items-center gap-1 text-[#F5F7FA]">
                                        <Star className="size-4 fill-amber-400 text-amber-400" />
                                        <span className="font-semibold">
                                            {creator.rating.toFixed(2)}
                                        </span>
                                        <span className="text-[#8B9099]">
                                            ({creator.reviewsCount ?? 0}{" "}
                                            reviews)
                                        </span>
                                    </div>

                                    {creator.responseRate ? (
                                        <div className="flex items-center gap-1 text-[#8B9099]">
                                            <Clock className="size-3.5 text-primary" />
                                            <span>
                                                {creator.responseRate} response
                                                rate
                                            </span>
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 self-start sm:self-center">
                            <Button
                                variant="outline"
                                onClick={handleToggleWatchlist}
                                className={`text-sm ${
                                    isWatchlisted
                                        ? "border-primary/60 text-primary"
                                        : ""
                                }`}
                            >
                                <Bookmark
                                    className={`mr-2 size-4 ${
                                        isWatchlisted
                                            ? "fill-primary text-primary"
                                            : ""
                                    }`}
                                />
                                {isWatchlisted ? "Watchlisted" : "Watchlist"}
                            </Button>
                        </div>
                    </div>
                </section>

                <div className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_420px]">
                    <div className="min-w-0 space-y-6 sm:space-y-8">
                        {/* PRICE CHART (mobile layout; desktop version lives above trading) */}
                        <section className="rounded-3xl surface-box p-4 sm:p-6 lg:hidden">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <p className="text-xs text-[#8B9099]">Current price</p>
                                    <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                                        <span className="text-3xl font-bold tracking-tight tabular-nums text-[#F5F7FA]">
                                            {creator.price}
                                        </span>
                                        <span className="text-sm text-[#8B9099]">/ min</span>
                                        <span
                                            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                                                isPositive
                                                    ? "bg-[#22C55E]/10 text-[#22C55E]"
                                                    : "bg-[#EF4444]/10 text-[#EF4444]"
                                            }`}
                                        >
                                            {isPositive ? (
                                                <TrendingUp className="size-3.5" />
                                            ) : (
                                                <TrendingDown className="size-3.5" />
                                            )}
                                            {isPositive ? "+" : ""}
                                            {creator.change.toFixed(2)}%
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center rounded-xl border border-border bg-[#151518] p-1">
                                    {(["1D", "1W", "1M", "1Y"] as ChartTimeframe[]).map((period) => (
                                        <button
                                            key={period}
                                            type="button"
                                            onClick={() => setCreatorTimeframe(period)}
                                            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                                creatorTimeframe === period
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
                                data={creatorChartData}
                                showVolume={false}
                                referencePrice={numericPrice}
                                timeframe={creatorTimeframe}
                                className="mt-4"
                            />

                        </section>

                        <div className="border-b border-border">
                            <div className="flex items-center gap-6 overflow-x-auto pb-px [scrollbar-width:none] sm:gap-8 [&::-webkit-scrollbar]:hidden">
                                {(
                                    [
                                        { id: "about", label: "About Me" },
                                        { id: "market", label: "Market" },
                                        { id: "activity", label: "Activity" },
                                        { id: "reviews", label: "Reviews" },
                                    ] as const
                                ).map((tab) => {
                                    const isActive = activeTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setActiveTab(tab.id)}
                                            className={`relative pb-3 text-sm font-medium transition-colors whitespace-nowrap ${
                                                isActive
                                                    ? "text-primary"
                                                    : "text-[#8B9099] hover:text-[#F5F7FA]"
                                            }`}
                                        >
                                            {tab.label}
                                            {isActive ? (
                                                <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-primary" />
                                            ) : null}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {activeTab === "about" ? (
                            <div className="space-y-10">
                                <section>
                                    <h2 className="text-base font-semibold text-[#F5F7FA]">
                                        About {creator.name}
                                    </h2>
                                    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#8B9099]">
                                        {creator.description}
                                    </p>

                                    <div className="mt-6">
                                        <StatStrip
                                            stats={[
                                                { label: "Rate / Minute", value: creator.price },
                                                { label: "Avg. Rating", value: `★ ${creator.rating.toFixed(2)}` },
                                                { label: "Response Time", value: "< 2 hours" },
                                            ]}
                                        />
                                    </div>
                                </section>

                                <section>
                                    <div>
                                        <h2 className="text-base font-semibold text-[#F5F7FA]">
                                            Get access to {creator.name}
                                        </h2>
                                        <p className="mt-1 text-xs text-[#8B9099]">
                                            Use your purchased minutes to connect
                                            with {creator.name}
                                        </p>
                                    </div>

                                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                        <div className="flex flex-col justify-between rounded-2xl surface-box p-5 transition-colors hover:border-primary/40">
                                            <div>
                                                <div className="flex size-11 items-center justify-center rounded-xl border border-border bg-[#0D0D0F] text-primary">
                                                    <MessageSquare className="size-5" />
                                                </div>
                                                <h3 className="mt-4 text-sm font-semibold text-[#F5F7FA]">
                                                    Direct Message
                                                </h3>
                                                <p className="mt-1.5 text-xs leading-5 text-[#8B9099]">
                                                    1-on-1 private messaging.
                                                    Ask questions, get advice,
                                                    or discuss collaborations
                                                    directly.
                                                </p>
                                            </div>

                                            <div className="mt-5 border-t border-border pt-4">
                                                <Button
                                                    onClick={() =>
                                                        handleAccessClick("dm")
                                                    }
                                                    className="w-full"
                                                >
                                                    {!ready || !authenticated ? (
                                                        <span className="flex items-center gap-1.5">
                                                            <Lock className="size-3.5" />
                                                            Login to Message
                                                        </span>
                                                    ) : (
                                                        "Start Message"
                                                    )}
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="flex flex-col justify-between rounded-2xl surface-box p-5 transition-colors hover:border-primary/40">
                                            <div>
                                                <div className="flex size-11 items-center justify-center rounded-xl border border-border bg-[#0D0D0F] text-primary">
                                                    <Users className="size-5" />
                                                </div>
                                                <h3 className="mt-4 text-sm font-semibold text-[#F5F7FA]">
                                                    Group Chat
                                                </h3>
                                                <p className="mt-1.5 text-xs leading-5 text-[#8B9099]">
                                                    Access {creator.name}&apos;s
                                                    private holder circle, live
                                                    discussions, and community
                                                    updates.
                                                </p>
                                            </div>

                                            <div className="mt-5 border-t border-border pt-4">
                                                <Button
                                                    onClick={() =>
                                                        handleAccessClick(
                                                            "group"
                                                        )
                                                    }
                                                    className="w-full"
                                                >
                                                    {!ready || !authenticated ? (
                                                        <span className="flex items-center gap-1.5">
                                                            <Lock className="size-3.5" />
                                                            Login to Join
                                                        </span>
                                                    ) : (
                                                        "Join Group Chat"
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </section>
                            </div>
                        ) : null}

                        {activeTab === "market" ? (
                            <section className="space-y-8">
                                <StatStrip
                                    stats={[
                                        { label: "Price / Minute", value: creator.price },
                                        {
                                            label: "24h Change",
                                            value: `${isPositive ? "+" : ""}${creator.change.toFixed(2)}%`,
                                            valueClassName: isPositive
                                                ? "text-[#22C55E]"
                                                : "text-[#EF4444]",
                                        },
                                        { label: "24h Volume", value: "$4,820" },
                                        { label: "Minutes Circulating", value: "1,240 min" },
                                    ]}
                                />

                            </section>
                        ) : null}

                        {activeTab === "activity" ? (
                            <section>
                                <div>
                                    <h2 className="text-base font-semibold text-[#F5F7FA]">
                                        Activity History
                                    </h2>
                                    <p className="mt-0.5 text-xs text-[#8B9099]">
                                        Recent transactions and completed
                                        sessions for {creator.name}
                                    </p>
                                </div>

                                <div className="mt-4 divide-y divide-border border-y border-border">
                                    {[
                                        {
                                            action: `Time purchased (${creator.name})`,
                                            amount: "30 minutes",
                                            time: "35m ago",
                                            type: "buy",
                                        },
                                        {
                                            action: `1-on-1 session completed`,
                                            amount: "15 minutes",
                                            time: "3h ago",
                                            type: "session",
                                        },
                                        {
                                            action: `Time listed`,
                                            amount: "120 minutes",
                                            time: "1d ago",
                                            type: "list",
                                        },
                                    ].map((item, index) => (
                                        <div
                                            key={index}
                                            className="flex items-center justify-between gap-3 py-3.5"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="flex size-9 items-center justify-center rounded-xl border border-border bg-[#0D0D0F] text-primary">
                                                    <Clock className="size-4" />
                                                </div>
                                                <div>
                                                    <p className="text-xs font-semibold text-[#F5F7FA]">
                                                        {item.action}
                                                    </p>
                                                    <p className="text-[11px] text-[#8B9099]">
                                                        {item.amount}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="text-xs text-[#8B9099]">
                                                {item.time}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        ) : null}

                        {activeTab === "reviews" ? (
                            <section>
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
                                    <div>
                                        <h2 className="text-base font-semibold text-[#F5F7FA]">
                                            Reviews & Ratings
                                        </h2>
                                        <p className="mt-0.5 text-xs text-[#8B9099]">
                                            Verified feedback from session
                                            participants
                                        </p>
                                    </div>

                                    <div className="flex items-baseline gap-2">
                                        <span className="text-3xl font-semibold text-[#F5F7FA]">
                                            {creator.rating.toFixed(2)}
                                        </span>
                                        <div className="flex items-center text-amber-400">
                                            <Star className="size-4 fill-amber-400" />
                                            <Star className="size-4 fill-amber-400" />
                                            <Star className="size-4 fill-amber-400" />
                                            <Star className="size-4 fill-amber-400" />
                                            <Star className="size-4 fill-amber-400" />
                                        </div>
                                        <span className="text-xs text-[#8B9099]">
                                            out of 5.0
                                        </span>
                                    </div>
                                </div>

                                <div className="flex min-h-[220px] flex-col items-center justify-center text-center py-10">
                                    <div className="flex size-12 items-center justify-center rounded-2xl border border-border bg-[#151518] text-[#8B9099]">
                                        <Star className="size-6" />
                                    </div>
                                    <p className="mt-4 text-sm font-semibold text-[#F5F7FA]">
                                        No reviews yet
                                    </p>
                                    <p className="mt-1.5 max-w-xs text-xs text-[#8B9099]">
                                        Reviews will appear here once sessions
                                        with {creator.name} are completed.
                                    </p>
                                </div>
                            </section>
                        ) : null}
                    </div>

                    <div className="min-w-0">
                        <div className="space-y-5 lg:sticky lg:top-[calc(var(--shell-header-height)+1.5rem)]">
                            <Card className="hidden min-w-0 rounded-3xl surface-box p-3 lg:block">
                                <div className="mb-2 flex items-center gap-3 border-b border-border pb-2">
                                    <div className="size-9 shrink-0 overflow-hidden rounded-xl border border-border bg-[#151518]">
                                        <img src={creator.image} alt="" className="size-full object-cover" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="truncate text-base font-semibold text-[#F5F7FA]">
                                            {creator.name}
                                        </p>
                                        <p className="mt-0.5 text-xs text-[#8B9099]">
                                            {creator.price} / min · creator access
                                        </p>
                                    </div>
                                </div>

                                <section className="mb-4 border-b border-border pb-4">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <p className="text-xs text-[#8B9099]">Current price</p>
                                            <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                                                <span className="text-2xl font-bold tracking-tight tabular-nums text-[#F5F7FA]">
                                                    {creator.price}
                                                </span>
                                                <span className="text-xs text-[#8B9099]">/ min</span>
                                                <span
                                                    className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                                                        isPositive
                                                            ? "bg-[#22C55E]/10 text-[#22C55E]"
                                                            : "bg-[#EF4444]/10 text-[#EF4444]"
                                                    }`}
                                                >
                                                    {isPositive ? (
                                                        <TrendingUp className="size-3" />
                                                    ) : (
                                                        <TrendingDown className="size-3" />
                                                    )}
                                                    {isPositive ? "+" : ""}
                                                    {creator.change.toFixed(2)}%
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center rounded-lg border border-border bg-[#151518] p-1">
                                            {(["1D", "1W", "1M", "1Y"] as ChartTimeframe[]).map((period) => (
                                                <button
                                                    key={period}
                                                    type="button"
                                                    onClick={() => setCreatorTimeframe(period)}
                                                    className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                                                        creatorTimeframe === period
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
                                        data={creatorChartData}
                                        compact
                                        showVolume={false}
                                        referencePrice={numericPrice}
                                        timeframe={creatorTimeframe}
                                        ultraCompact
                                        className="mt-1"
                                    />
                                </section>

                                <TradePanel
                                    side={tradeMode}
                                    onSideChange={setTradeMode}
                                    price={creator.price}
                                    selectedMinutes={selectedMinutes}
                                    isCustom={isCustom}
                                    customMinutes={customMinutes}
                                    onPreset={(mins) => {
                                        setIsCustom(false);
                                        setSelectedMinutes(mins);
                                    }}
                                    onCustomChange={(value) => {
                                        setIsCustom(true);
                                        setCustomMinutes(value);
                                    }}
                                    activeMinutes={activeMinutes}
                                    totalCost={totalCost}
                                    isSignedIn={ready && authenticated}
                                    compact
                                    onSubmit={handleTradeSubmit}
                                />
                            </Card>

                            <Card className="min-w-0 rounded-3xl surface-box p-5 sm:p-6">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-semibold text-[#F5F7FA]">
                                        Your Position
                                    </h3>
                                    <Wallet className="size-4 text-[#8B9099]" />
                                </div>

                                {ready && authenticated ? (
                                    <div className="mt-4 space-y-3">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-[#8B9099]">
                                                Owned minutes
                                            </span>
                                            <span className="font-semibold text-[#F5F7FA]">
                                                0 min
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-[#8B9099]">
                                                Current value
                                            </span>
                                            <span className="font-semibold text-[#F5F7FA]">
                                                $0.00
                                            </span>
                                        </div>

                                        <p className="pt-2 text-center text-xs text-[#8B9099]">
                                            No active position in {creator.name}
                                            .
                                        </p>
                                    </div>
                                ) : (
                                    <div className="mt-4 flex flex-col items-center justify-center py-2 text-center">
                                        <p className="text-xs text-[#8B9099]">
                                            Login to view your position.
                                        </p>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                login()
                                            }
                                            className="mt-3 text-xs"
                                        >
                                            Login
                                        </Button>
                                    </div>
                                )}
                            </Card>
                        </div>
                    </div>
                </div>
            </div>

            <div className="h-20 lg:hidden" aria-hidden="true" />

            <div className={`fixed inset-x-0 bottom-(--shell-footer-height) z-30 border-t border-border bg-[#0D0D0F]/95 px-4 py-3 shadow-[0_-12px_32px_rgb(0_0_0/0.35)] backdrop-blur-xl transition-transform duration-200 lg:hidden ${mobileTradeBarVisible ? "translate-y-0" : "translate-y-full"}`}>
                <div className="mx-auto grid max-w-md grid-cols-2 gap-3">
                    <SideButton
                        side="buy"
                        price={creator.price}
                        selected={false}
                        onClick={() => {
                            setTradeMode("buy");
                            setTradeSheetOpen(true);
                        }}
                    />
                    <SideButton
                        side="sell"
                        price={creator.price}
                        selected={false}
                        onClick={() => {
                            setTradeMode("sell");
                            setTradeSheetOpen(true);
                        }}
                    />
                </div>
            </div>

            {/* Trade form: shadcn Sheet sliding up from the bottom. Full width on phones,
                a centered 32rem panel on larger screens. */}
            <Sheet open={tradeSheetOpen} onOpenChange={setTradeSheetOpen}>
                <SheetContent
                    side="bottom"
                    className="trade-sheet-content mx-auto max-h-[90dvh] w-full max-w-lg gap-0 overflow-y-auto rounded-t-3xl border-x border-border bg-[#0D0D0F] px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 shadow-2xl sm:max-h-[min(720px,calc(100dvh-3rem))] sm:max-w-[556px] sm:rounded-2xl sm:border"
                >
                    <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-[#2A2C31] sm:hidden" aria-hidden="true" />
                    <div className="mb-5 flex items-center gap-3 sm:hidden">
                        <div className="size-11 shrink-0 overflow-hidden rounded-xl border border-border bg-[#151518]">
                            <img src={creator.image} alt="" className="size-full object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-base font-semibold text-[#F5F7FA]">
                                {creator.name}
                            </p>
                            <p className="mt-0.5 text-xs text-[#8B9099]">
                                {creator.price} / min · creator access
                            </p>
                        </div>
                    </div>
                    <SheetHeader className="mb-5 hidden p-0 pr-10 sm:block">
                        <SheetTitle className="text-sm font-semibold text-[#F5F7FA]">
                            Trade {creator.name}
                        </SheetTitle>
                        <SheetDescription className="text-xs text-[#8B9099]">
                            {creator.price} / min · choose Buy or Sell and the minutes
                        </SheetDescription>
                    </SheetHeader>
                        <TradePanel
                            side={tradeMode}
                            onSideChange={setTradeMode}
                            price={creator.price}
                            selectedMinutes={selectedMinutes}
                            isCustom={isCustom}
                            customMinutes={customMinutes}
                            onPreset={(mins) => {
                                setIsCustom(false);
                                setSelectedMinutes(mins);
                            }}
                            onCustomChange={(value) => {
                                setIsCustom(true);
                                setCustomMinutes(value);
                            }}
                            activeMinutes={activeMinutes}
                            totalCost={totalCost}
                            isSignedIn={ready && authenticated}
                            compact
                            onSubmit={() => {
                                handleTradeSubmit();
                                setTradeSheetOpen(false);
                            }}
                        />
                </SheetContent>
            </Sheet>
        </main>
    );
}

/* ---------- Trade (Polymarket-style Buy / Sell) ---------- */

// Big side button: blue for Buy, red for Sell. Filled when selected, tinted otherwise.
function SideButton({
    side,
    price,
    selected,
    compact = false,
    onClick,
}: {
    side: TradeSide;
    price: string;
    selected: boolean;
    compact?: boolean;
    onClick: () => void;
}) {
    const isBuy = side === "buy";
    const tone = isBuy
        ? selected
            ? "bg-primary text-primary-foreground"
            : "bg-primary/12 text-primary hover:bg-primary/20"
        : selected
          ? "bg-[#EF4444] text-white"
          : "bg-[#EF4444]/12 text-[#EF4444] hover:bg-[#EF4444]/20";

    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={`flex items-center justify-center gap-2 font-semibold transition-colors active:scale-[0.98] ${
                compact
                    ? "h-10 rounded-lg text-xs"
                    : "h-12 rounded-xl text-sm"
            } ${tone}`}
        >
            {isBuy ? "Buy" : "Sell"}
            <span className={`font-medium tabular-nums opacity-80 ${compact ? "max-sm:hidden" : ""}`}>{price}</span>
        </button>
    );
}

function TradePanel({
    side,
    onSideChange,
    price,
    selectedMinutes,
    isCustom,
    customMinutes,
    onPreset,
    onCustomChange,
    activeMinutes,
    totalCost,
    isSignedIn,
    compact = false,
    onSubmit,
}: {
    side: TradeSide | null;
    onSideChange: (side: TradeSide) => void;
    price: string;
    selectedMinutes: number;
    isCustom: boolean;
    customMinutes: string;
    onPreset: (minutes: number) => void;
    onCustomChange: (value: string) => void;
    activeMinutes: number;
    totalCost: string;
    isSignedIn: boolean;
    compact?: boolean;
    onSubmit: () => void;
}) {
    const isBuy = side !== "sell";

    return (
        <div>
            <div className={`grid grid-cols-2 ${compact ? "gap-2" : "gap-3"}`}>
                <SideButton side="buy" price={price} selected={side === "buy"} compact={compact} onClick={() => onSideChange("buy")} />
                <SideButton side="sell" price={price} selected={side === "sell"} compact={compact} onClick={() => onSideChange("sell")} />
            </div>

            {side === null ? (
                <p className="mt-4 text-center text-xs text-[#8B9099]">
                    Choose Buy or Sell to enter an amount.
                </p>
            ) : (
                <div className="animate-in fade-in slide-in-from-top-1 duration-150">
                    <div className={`${compact ? "mt-3" : "mt-5"} flex flex-wrap gap-1.5`}>
                        {[15, 30, 60].map((mins) => {
                            const isSelected = !isCustom && selectedMinutes === mins;
                            return (
                                <button
                                    key={mins}
                                    type="button"
                                    onClick={() => onPreset(mins)}
                                    className={`rounded-lg px-3 ${
                                        compact ? "py-1" : "py-1.5"
                                    } text-[11px] font-medium tabular-nums transition-colors active:scale-95 ${
                                        isSelected
                                            ? "bg-[#2A2C31] text-[#F5F7FA]"
                                            : "bg-[#1C1D21] text-[#8B9099] hover:bg-[#24262B] hover:text-[#F5F7FA]"
                                    }`}
                                >
                                    {mins} min
                                </button>
                            );
                        })}
                    </div>

                    <div className={`${compact ? "mt-2" : "mt-3"} relative`}>
                        <input
                            type="text"
                            inputMode="numeric"
                            placeholder="Custom minutes"
                            aria-label="Custom minutes"
                            value={isCustom ? customMinutes : String(selectedMinutes)}
                            // Text input (not number) so scroll/arrow keys don't change the value.
                            onChange={(e) => onCustomChange(e.target.value.replace(/\D/g, ""))}
                            className={`w-full rounded-xl border bg-[#151518] ${
                                compact ? "py-2.5" : "py-3.5"
                            } pl-3.5 pr-12 text-xs text-[#F5F7FA] outline-none transition-all placeholder:text-[#555A63] ${
                                isCustom ? "border-primary ring-1 ring-primary/30" : "border-border focus:border-primary/50"
                            }`}
                        />
                        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#8B9099]">
                            min
                        </span>
                    </div>

                    <div className={`${compact ? "mt-3 p-3" : "mt-5 p-4"} space-y-2 rounded-2xl border border-border bg-[#151518] text-xs text-[#8B9099]`}>
                        <div className="flex items-center justify-between">
                            <span>Total minutes</span>
                            <span className="font-medium tabular-nums text-[#F5F7FA]">{activeMinutes} min</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span>{isBuy ? "Estimated cost" : "Estimated return"}</span>
                            <span className="text-base font-bold tabular-nums text-[#F5F7FA]">${totalCost}</span>
                        </div>
                    </div>

                    {/* Theme button (darker top border). Sell keeps the same shape in red. */}
                    <Button
                        type="button"
                        onClick={onSubmit}
                        disabled={isSignedIn && activeMinutes <= 0}
                        className={`${compact ? "mt-3 h-10" : "mt-5 h-11"} w-full gap-2 ${
                            isBuy
                                ? ""
                                : "border-[#B91C1C] border-t-[#B91C1C] bg-[#EF4444] text-white hover:bg-[#DC2626] active:bg-[#B91C1C]"
                        }`}
                    >
                        {!isSignedIn ? (
                            <>
                                <Lock className="size-4" />
                                Login to {isBuy ? "buy" : "sell"}
                            </>
                        ) : isBuy ? (
                            activeMinutes > 0 ? `Buy ${activeMinutes} minutes` : "Buy minutes"
                        ) : activeMinutes > 0 ? (
                            `Sell ${activeMinutes} minutes`
                        ) : (
                            "Sell minutes"
                        )}
                    </Button>
                </div>
            )}
        </div>
    );
}
