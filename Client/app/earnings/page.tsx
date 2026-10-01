"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronDown, ChevronRight } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";

import { BarChart, LineChart } from "@/components/earnings/charts";
import { PageSpinner } from "@/components/layout/page-spinner";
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

    const filters = (
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:w-auto">
            <SelectField
                label="Period"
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
                icon={<CalendarDays className="size-3.5 text-[#8B9099]" />}
                value={String(rangeCount)}
                onChange={(value) => setRangeCount(Number(value))}
                options={rangeOptions[period].map((count) => ({
                    value: String(count),
                    label: formatRangeLabel(period, count),
                }))}
            />
        </div>
    );

    return (
        <main>
            <div className="mx-auto max-w-[1600px] px-4 pb-6 sm:px-6 sm:pb-8 lg:px-10">
                {/* Tabs */}
                <div className="-mx-4 border-b border-border px-4 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
                    <div
                        role="tablist"
                        aria-label="Earnings sections"
                        className="flex gap-6 overflow-x-auto [scrollbar-width:none] sm:gap-8 [&::-webkit-scrollbar]:hidden"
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
                                    className={`relative shrink-0 whitespace-nowrap py-3.5 text-sm font-medium transition-colors ${
                                        isActive ? "text-[#F5F7FA]" : "text-[#8B9099] hover:text-[#F5F7FA]"
                                    }`}
                                >
                                    {tab.label}
                                    {isActive ? (
                                        <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
                                    ) : null}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {activeTab === "overview" ? (
                    <div className="mt-5 space-y-6 sm:mt-6 sm:space-y-8">
                        {filters}

                        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                            <section className="flex flex-col rounded-2xl border border-border bg-[#0D0D0F] p-4 sm:p-5">
                                <h2 className="text-xs text-[#8B9099]">Total earnings</h2>
                                <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-[#F5F7FA] sm:text-3xl">
                                    {formatMoney(totalEarnings)}
                                </p>
                                <BarChart
                                    data={earningsSeries}
                                    formatValue={formatMoney}
                                    className="mt-3 flex h-40 flex-col sm:h-48"
                                />
                            </section>

                            <section className="flex flex-col rounded-2xl border border-border bg-[#0D0D0F] p-4 sm:p-5">
                                <h2 className="text-xs text-[#8B9099]">Total time holders</h2>
                                <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-[#F5F7FA] sm:text-3xl">
                                    {totalHolders}
                                </p>
                                <LineChart
                                    values={holderSeries}
                                    startLabel={buckets[0]?.label}
                                    endLabel={buckets[buckets.length - 1]?.label}
                                    className="mt-3 flex h-40 flex-col pt-5 sm:h-48 [&>svg]:min-h-0 [&>svg]:flex-1"
                                />
                            </section>
                        </div>

                        <section>
                            <div className="flex items-center justify-between">
                                <h2 className="text-base font-semibold text-[#F5F7FA]">Time holders</h2>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab("holders")}
                                    aria-label="View all time holders"
                                    className="flex size-8 items-center justify-center rounded-full border border-border bg-[#151518] text-[#8B9099] transition-colors hover:text-[#F5F7FA]"
                                >
                                    <ChevronRight className="size-4" />
                                </button>
                            </div>
                            <HolderList holders={holders.slice(0, 4)} className="mt-3" />
                        </section>
                    </div>
                ) : null}

                {activeTab === "history" ? (
                    <div className="mt-5 space-y-6 sm:mt-6 sm:space-y-8">
                        {filters}

                        <section className="rounded-2xl border border-border bg-[#0D0D0F] p-4 sm:p-5">
                            <BarChart
                                data={earningsSeries}
                                formatValue={formatMoney}
                                className="flex h-52 flex-col sm:h-64"
                            />
                        </section>

                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                            <div className="rounded-2xl border border-primary/40 bg-primary/5 p-4 sm:p-5">
                                <p className="text-xs text-[#8B9099]">Total earnings</p>
                                <p className="mt-1 truncate text-xl font-semibold tabular-nums text-[#F5F7FA] sm:text-2xl">
                                    {formatMoney(totalEarnings)}
                                </p>
                            </div>
                            <div className="rounded-2xl border border-border bg-[#0D0D0F] p-4 sm:p-5">
                                <p className="text-xs text-[#8B9099]">Your time holders</p>
                                <p className="mt-1 text-xl font-semibold tabular-nums text-[#F5F7FA] sm:text-2xl">
                                    {totalHolders}
                                </p>
                            </div>
                        </div>

                        <section>
                            <h2 className="text-base font-semibold text-[#F5F7FA]">Recent earnings</h2>
                            <ul className="mt-3 space-y-2">
                                {events.map((event) => {
                                    const isPurchase = event.kind === "purchase";
                                    return (
                                        <li
                                            key={event.id}
                                            className="flex items-center gap-3 rounded-2xl border border-border bg-[#0D0D0F] px-3.5 py-3 sm:px-4"
                                        >
                                            <div
                                                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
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
                                                    {isPurchase ? "Bought" : "Redeemed"} {event.minutes} min ·{" "}
                                                    {event.date.toLocaleDateString("en-GB", {
                                                        day: "numeric",
                                                        month: "short",
                                                    })}
                                                </p>
                                            </div>
                                            <p className="shrink-0 text-sm font-semibold tabular-nums text-[#22C55E]">
                                                +{formatMoney(event.amount)}
                                            </p>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    </div>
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
        </main>
    );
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
        <label className="relative block min-w-0 sm:w-48">
            <span className="sr-only">{label}</span>
            {icon ? (
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">{icon}</span>
            ) : null}
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={`h-10 w-full cursor-pointer appearance-none truncate rounded-xl border border-border bg-[#0D0D0F] pr-9 text-xs font-medium text-[#F5F7FA] outline-none transition-colors focus:border-primary/40 focus:ring-1 focus:ring-primary/30 ${
                    icon ? "pl-8" : "pl-3.5"
                }`}
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value} className="bg-[#0D0D0F]">
                        {option.label}
                    </option>
                ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-[#8B9099]" />
        </label>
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
        <ul className={`grid gap-2 lg:grid-cols-2 lg:gap-3 ${className}`}>
            {holders.map((holder) => {
                const isPositive = holder.change >= 0;
                return (
                    <li
                        key={holder.id}
                        className="flex items-center gap-3 rounded-2xl border border-border bg-[#0D0D0F] px-3.5 py-3 sm:px-4"
                    >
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
