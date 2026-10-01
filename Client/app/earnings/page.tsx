"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, BarChart3, CalendarDays, ChevronRight } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";

import { BarChart, LineChart } from "@/components/earnings/charts";
import { PageSpinner } from "@/components/layout/page-spinner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getCreatorByUsername } from "@/data/creators";
import {
    formatRangeLabel,
    getMockEarningEvents,
    getMockEarnings,
    getMockTimeHolders,
    periodOptions,
    rangeOptions,
    type EarningsPeriod,
    type TimeHolder,
} from "@/data/earnings";
import { formatUsd } from "@/data/market";
import { useCurrentUser } from "@/hooks/users/use-current-user";

type EarningsTab = "overview" | "history" | "holders";

const tabs: { id: EarningsTab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "history", label: "Earning History" },
    { id: "holders", label: "Time Holders" },
];

// Fallback rate until the user's own market price comes from the backend.
const DEFAULT_PRICE_PER_MINUTE = 14.5;

function formatMoney(value: number) {
    return value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export default function EarningsPage() {
    const router = useRouter();
    const { ready, authenticated } = usePrivy();
    const currentUserQuery = useCurrentUser();
    const [activeTab, setActiveTab] = useState<EarningsTab>("overview");
    const [period, setPeriod] = useState<EarningsPeriod>("daily");
    const [rangeCount, setRangeCount] = useState(rangeOptions.daily[0]);

    useEffect(() => {
        if (ready && !authenticated) {
            router.replace("/");
        }
    }, [authenticated, ready, router]);

    const username = currentUserQuery.data?.user?.username ?? "me";
    const matchedCreator = getCreatorByUsername(username);
    const pricePerMinute =
        parseFloat(matchedCreator?.price.replace(/[^0-9.]/g, "") ?? "") || DEFAULT_PRICE_PER_MINUTE;

    const buckets = useMemo(
        () => getMockEarnings(username, period, rangeCount, pricePerMinute),
        [username, period, rangeCount, pricePerMinute],
    );
    const holders = useMemo(
        () => getMockTimeHolders(username, pricePerMinute),
        [username, pricePerMinute],
    );
    const events = useMemo(
        () => getMockEarningEvents(username, holders, pricePerMinute),
        [username, holders, pricePerMinute],
    );

    const totalEarnings = buckets.reduce((sum, b) => sum + b.amount, 0);
    const earningsSeries = buckets.map((b) => ({ label: b.label, value: b.amount }));
    // Cumulative holders over the range, ending at today's holder count.
    const holderSeries = useMemo(() => {
        const newInRange = buckets.reduce((sum, b) => sum + b.newHolders, 0);
        const base = Math.max(holders.length - newInRange, 0);
        return buckets.map((_, i) =>
            buckets.slice(0, i + 1).reduce((sum, b) => sum + b.newHolders, base),
        );
    }, [buckets, holders.length]);
    const totalHolders = holderSeries[holderSeries.length - 1] ?? holders.length;

    // Waiting for Privy also keeps the date labels (local timezone) client-only.
    if (!ready || !authenticated) {
        return <PageSpinner label={ready ? "Redirecting" : "Loading"} />;
    }

    const rangeLabel = formatRangeLabel(period, rangeCount);

    // Group the event feed under day headings (Today, Yesterday, then dates).
    const eventGroups: { label: string; items: typeof events }[] = [];
    for (const event of events) {
        const label = formatDayHeading(event.date);
        const group = eventGroups[eventGroups.length - 1];
        if (group?.label === label) group.items.push(event);
        else eventGroups.push({ label, items: [event] });
    }

    return (
        <main>
            {/* Same shape as Home: tab content on the left, a fixed summary column on the right.
                Below xl the summary column sits above the tabs as a compact strip. */}
            <div className="mx-auto grid max-w-[1600px] gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 xl:min-h-[calc(100dvh-var(--shell-header-height))] xl:grid-cols-[minmax(0,1fr)_380px]">
                {/* SUMMARY COLUMN */}
                <aside className="min-w-0 xl:col-start-2 xl:row-start-1">
                    {/* On xl the column is sticky. The top padding equals the tabs row (h-12) plus its
                        gap (1.5rem), so the dropdowns start level with the Earnings chart. */}
                    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:sticky xl:top-[calc(var(--shell-header-height)+2rem)] xl:flex xl:flex-col xl:gap-4 xl:pt-[4.5rem]">
                        <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2 sm:col-span-2 sm:grid-cols-2 sm:gap-2.5">
                            <SelectField
                                label="Period"
                                icon={<BarChart3 className="size-3.5 text-[#8B9099]" />}
                                value={period}
                                onChange={(value) => {
                                    const next = value as EarningsPeriod;
                                    setPeriod(next);
                                    setRangeCount(rangeOptions[next][0]);
                                }}
                                options={periodOptions}
                            />
                            <SelectField
                                label="Date range"
                                icon={<CalendarDays className=" size-3.5 text-[#8B9099]"  />}
                                value={String(rangeCount)}
                                onChange={(value) => setRangeCount(Number(value))}
                                options={rangeOptions[period].map((count) => ({
                                    value: String(count),
                                    label: formatRangeLabel(period, count),
                                }))}
                            />
                        </div>

                        <section className="rounded-2xl surface-box p-4 sm:p-5">
                            <h2 className="text-xs text-[#8B9099]">Total earnings</h2>
                            <p className="mt-1 truncate text-2xl font-semibold tracking-tight tabular-nums text-[#F5F7FA] sm:text-3xl">
                                {formatMoney(totalEarnings)}
                            </p>
                            <p className="mt-1 text-[11px] text-[#8B9099]">{rangeLabel}</p>
                        </section>

                        <section className="flex flex-col rounded-2xl surface-box p-4 sm:p-5">
                            <div className="flex items-baseline justify-between gap-3">
                                <h2 className="text-xs text-[#8B9099]">Total time holders</h2>
                                <p className="text-2xl font-semibold tracking-tight tabular-nums text-[#F5F7FA]">
                                    {totalHolders}
                                </p>
                            </div>
                            <LineChart
                                values={holderSeries}
                                startLabel={buckets[0]?.label}
                                endLabel={buckets[buckets.length - 1]?.label}
                                className="mt-3 flex h-28 flex-col pt-3 xl:h-48 [&>svg]:min-h-0 [&>svg]:flex-1"
                            />
                        </section>
                    </div>
                </aside>

                {/* MAIN COLUMN */}
                <div className="flex min-w-0 flex-col xl:col-start-1 xl:row-start-1">
                    <div
                        role="tablist"
                        aria-label="Earnings sections"
                        className="inline-flex h-12 max-w-full self-start overflow-x-auto rounded-xl border border-border bg-[#151518] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                        {tabs.map((tab) => {
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-medium transition-colors sm:px-5 sm:text-sm ${
                                        isActive
                                            ? "bg-[#24262B] text-[#F5F7FA]"
                                            : "text-[#8B9099] hover:text-[#F5F7FA]"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    {activeTab === "overview" ? (
                        <div className="mt-5 flex flex-1 flex-col gap-6 sm:mt-6 sm:gap-8">
                            <section className="flex flex-col rounded-2xl surface-box p-4 sm:p-6 xl:flex-1">
                                <div className="flex items-baseline justify-between gap-3">
                                    <h2 className="text-sm font-semibold text-[#F5F7FA]">Earnings</h2>
                                    <p className="text-[11px] text-[#8B9099]">{rangeLabel}</p>
                                </div>
                                <BarChart
                                    data={earningsSeries}
                                    formatValue={formatMoney}
                                    className="mt-3 flex h-52 flex-col sm:h-72 xl:h-auto xl:min-h-72 xl:flex-1"
                                />
                            </section>

                            <section>
                                <div className="flex items-center justify-between">
                                    <h2 className="text-base font-semibold text-[#F5F7FA]">Top time holders</h2>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab("holders")}
                                        className="flex items-center gap-1 text-xs font-medium text-[#8B9099] transition-colors hover:text-primary"
                                    >
                                        View all
                                        <ChevronRight className="size-3.5" />
                                    </button>
                                </div>
                                <HolderList holders={holders.slice(0, 4)} className="mt-3" />
                            </section>
                        </div>
                    ) : null}

                    {activeTab === "history" ? (
                        <section className="mt-5 sm:mt-6">
                            <h2 className="text-base font-semibold text-[#F5F7FA]">Recent earnings</h2>
                            <p className="mt-0.5 text-xs text-[#8B9099]">
                                Purchases and redemptions of your minutes
                            </p>

                            {eventGroups.length === 0 ? (
                                <p className="mt-4 rounded-2xl border border-dashed border-border py-10 text-center text-xs text-[#8B9099]">
                                    No earnings yet.
                                </p>
                            ) : (
                                <div className="mt-4 space-y-5">
                                    {eventGroups.map((group) => (
                                        <div key={group.label}>
                                            <h3 className="mb-2 px-1 text-[11px] font-medium uppercase tracking-wider text-[#8B9099]">
                                                {group.label}
                                            </h3>
                                            <ul className="divide-y divide-border overflow-hidden rounded-2xl surface-box">
                                                {group.items.map((event) => {
                                                    const isPurchase = event.kind === "purchase";
                                                    return (
                                                        <li
                                                            key={event.id}
                                                            className="flex items-center gap-3 px-3.5 py-3 sm:px-4"
                                                        >
                                                            <div
                                                                className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
                                                                    isPurchase
                                                                        ? "bg-primary/10 text-primary"
                                                                        : "bg-[#22C55E]/10 text-[#22C55E]"
                                                                }`}
                                                            >
                                                                {isPurchase ? (
                                                                    <ArrowDownLeft className="size-4" />
                                                                ) : (
                                                                    <ArrowUpRight className="size-4" />
                                                                )}
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <p className="truncate text-sm font-medium text-[#F5F7FA]">
                                                                    {event.holder}
                                                                </p>
                                                                <p className="truncate text-[11px] text-[#8B9099]">
                                                                    {isPurchase ? "Bought" : "Redeemed"} {event.minutes} min
                                                                </p>
                                                            </div>
                                                            <p className="shrink-0 text-sm font-semibold tabular-nums text-[#22C55E]">
                                                                +{formatMoney(event.amount)}
                                                            </p>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    ) : null}

                    {activeTab === "holders" ? (
                        <section className="mt-5 sm:mt-6">
                            <div className="flex items-end justify-between gap-4">
                                <div>
                                    <h2 className="text-base font-semibold text-[#F5F7FA]">Time holders</h2>
                                    <p className="mt-0.5 text-xs text-[#8B9099]">
                                        People holding your minutes, by value
                                    </p>
                                </div>
                                <p className="shrink-0 text-xs text-[#8B9099]">
                                    <span className="font-semibold tabular-nums text-[#F5F7FA]">
                                        {holders.length}
                                    </span>{" "}
                                    holders
                                </p>
                            </div>
                            <HolderList holders={holders} className="mt-4" />
                        </section>
                    ) : null}
                </div>
            </div>
        </main>
    );
}

function formatDayHeading(date: Date) {
    const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const daysAgo = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000);
    if (daysAgo === 0) return "Today";
    if (daysAgo === 1) return "Yesterday";
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function SelectField({
    label,
    value,
    onChange,
    options,
    icon,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: { value: string; label: string }[];
    icon?: React.ReactNode;
}) {
    return (
        <Select
            items={options}
            value={value}
            onValueChange={(next) => {
                if (next !== null) onChange(next);
            }}
        >
            <SelectTrigger
                aria-label={label}
                className="w-full min-w-0 cursor-pointer gap-2 rounded-xl border-border bg-[#151518] px-3 text-left data-[size=default]:h-10 sm:gap-2.5 sm:px-3.5 sm:data-[size=default]:h-16 hover:border-primary/30 data-popup-open:border-primary/50 data-popup-open:ring-1 data-popup-open:ring-primary/30 dark:bg-[#151518] dark:hover:bg-[#151518] [&>svg]:size-3.5 [&>svg]:text-[#8B9099] [&>svg]:transition-transform data-popup-open:[&>svg]:rotate-180"
            >
                {icon ? (
                    <span className="flex shrink-0 items-center justify-center rounded-lg sm:size-9 sm:bg-[#1C1D21] [&_svg]:size-3.5 sm:[&_svg]:size-4">
                        {icon}
                    </span>
                ) : null}
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 leading-tight">
                    {/* The label only shows on the larger control; aria-label covers phones. */}
                    <span className="hidden text-[11px] font-medium text-[#8B9099] sm:block">{label}</span>
                    <SelectValue className="truncate text-xs font-semibold text-[#F5F7FA] sm:text-sm" />
                </span>
            </SelectTrigger>
            <SelectContent
                alignItemWithTrigger={false}
                align="start"
                sideOffset={6}
                className="rounded-xl border border-border bg-[#0D0D0F] p-1 shadow-2xl ring-0"
            >
                {options.map((option) => (
                    <SelectItem
                        key={option.value}
                        value={option.value}
                        className="cursor-pointer rounded-lg py-2 pl-2.5 text-xs font-medium sm:py-2.5 sm:text-sm text-[#8B9099] focus:bg-[#1C1D21] focus:text-[#F5F7FA] data-selected:text-primary [&_svg]:size-3.5 [&_svg]:text-primary"
                    >
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

function HolderList({ holders, className = "" }: { holders: TimeHolder[]; className?: string }) {
    if (holders.length === 0) {
        return (
            <p className={`rounded-2xl border border-dashed border-border py-10 text-center text-xs text-[#8B9099] ${className}`}>
                No one holds your time yet.
            </p>
        );
    }

    return (
        <ul className={`divide-y divide-border overflow-hidden rounded-2xl surface-box ${className}`}>
            {holders.map((holder) => {
                const isPositive = holder.change >= 0;
                return (
                    <li key={holder.id} className="flex items-center gap-3 px-3.5 py-3 sm:px-4">
                        {holder.image ? (
                            <img
                                src={holder.image}
                                alt=""
                                className="size-10 shrink-0 rounded-xl object-cover"
                            />
                        ) : (
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold uppercase text-primary">
                                {holder.name.charAt(0)}
                            </div>
                        )}
                        <div className="min-w-0 flex-1">
                            <div className="flex min-w-0 items-center gap-2">
                                <p className="truncate text-sm font-medium text-[#F5F7FA]">{holder.name}</p>
                                <span
                                    className={`shrink-0 text-[11px] font-medium tabular-nums ${
                                        isPositive ? "text-[#22C55E]" : "text-[#EF4444]"
                                    }`}
                                >
                                    {isPositive ? "+" : ""}
                                    {holder.change.toFixed(2)}%
                                </span>
                            </div>
                            <p className="text-[11px] text-[#8B9099]">
                                <span className="font-medium tabular-nums text-[#F5F7FA]">
                                    {holder.minutesHeld.toFixed(2)}
                                </span>{" "}
                                minutes held
                            </p>
                        </div>
                        <p className="shrink-0 text-right text-[11px] text-[#8B9099]">
                            Value{" "}
                            <span className="block text-sm font-semibold tabular-nums text-[#F5F7FA] sm:inline">
                                {formatUsd(holder.value)}
                            </span>
                        </p>
                    </li>
                );
            })}
        </ul>
    );
}
