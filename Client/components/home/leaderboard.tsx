"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import type { Creator } from "@/data/creators";
import { Sparkline } from "@/components/home/sparkline";
import { formatChange, parsePrice } from "@/components/home/utils";

type Board = "gainers" | "rated" | "priciest";

const BOARDS: { id: Board; label: string }[] = [
    { id: "gainers", label: "Top gainers" },
    { id: "rated", label: "Top rated" },
    { id: "priciest", label: "Most valued" },
];

// Ranked table of creators with switchable ranking. Columns collapse on small
// screens so each row stays one line.
export function Leaderboard({ creators, limit = 5 }: { creators: Creator[]; limit?: number }) {
    const [board, setBoard] = useState<Board>("gainers");

    const rows = useMemo(() => {
        const sorted = [...creators].sort((a, b) => {
            if (board === "rated") return b.rating - a.rating;
            if (board === "priciest") return parsePrice(b.price) - parsePrice(a.price);
            return b.change - a.change;
        });
        return sorted.slice(0, limit);
    }, [creators, board, limit]);

    return (
        <section className="min-w-0 rounded-3xl border border-border bg-[#0D0D0F] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Trophy className="size-4 text-amber-400" />
                    <h2 className="text-sm font-semibold text-[#F5F7FA]">Leaderboard</h2>
                </div>
                <div className="flex rounded-xl border border-border bg-[#121316] p-0.5">
                    {BOARDS.map((b) => (
                        <button
                            key={b.id}
                            type="button"
                            onClick={() => setBoard(b.id)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                board === b.id
                                    ? "bg-[#24262B] text-[#F5F7FA]"
                                    : "text-[#8B9099] hover:text-[#F5F7FA]"
                            }`}
                        >
                            {b.label}
                        </button>
                    ))}
                </div>
            </div>

            <ol className="mt-3 divide-y divide-border">
                {rows.map((creator, i) => {
                    const isPositive = creator.change >= 0;
                    return (
                        <li key={creator.username}>
                            <Link
                                href={`/creator/${creator.username}`}
                                className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-[#121316]"
                            >
                                <span
                                    className={`w-5 shrink-0 text-center text-xs font-semibold tabular-nums ${
                                        i === 0
                                            ? "text-amber-400"
                                            : i < 3
                                              ? "text-[#F5F7FA]"
                                              : "text-[#555A63]"
                                    }`}
                                >
                                    {i + 1}
                                </span>
                                <img
                                    src={creator.image}
                                    alt=""
                                    className="size-9 shrink-0 rounded-xl object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-[#F5F7FA]">
                                        {creator.name}
                                    </p>
                                    <p className="truncate text-[11px] text-[#8B9099]">
                                        {creator.category ?? `@${creator.username}`}
                                    </p>
                                </div>
                                <Sparkline
                                    seed={creator.username}
                                    price={creator.price}
                                    change={creator.change}
                                    showArea={false}
                                    className="hidden h-7 w-20 shrink-0 sm:block"
                                />
                                <div className="w-20 shrink-0 text-right">
                                    <p className="text-sm font-semibold tabular-nums text-[#F5F7FA]">
                                        {board === "rated" ? `★ ${creator.rating.toFixed(2)}` : creator.price}
                                    </p>
                                    <p
                                        className={`text-[11px] font-medium tabular-nums ${
                                            isPositive ? "text-[#22C55E]" : "text-[#EF4444]"
                                        }`}
                                    >
                                        {formatChange(creator.change)}
                                    </p>
                                </div>
                            </Link>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}
