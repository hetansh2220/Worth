"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Creator } from "@/data/creators";

type TradeEvent = {
    id: number;
    buyer: string;
    creator: Creator;
    side: "buy" | "sell";
    minutes: number;
    ageSeconds: number;
};

const BUYERS = ["0xmaya", "degen.sol", "anon_42", "kai.eth", "lumen", "vex", "orbit", "nadia.sol"];
const MINUTES = [5, 10, 15, 30, 60];
const MAX_EVENTS = 6;

// Deterministic pseudo-random pick so server and client render the same
// initial feed (no hydration mismatch); later events come from the interval.
function makeEvent(creators: Creator[], n: number, ageSeconds: number): TradeEvent {
    const pick = (len: number, salt: number) => (n * 7919 + salt * 104729) % len;
    return {
        id: n,
        buyer: BUYERS[pick(BUYERS.length, 1)],
        creator: creators[pick(creators.length, 2)],
        side: pick(5, 3) === 0 ? "sell" : "buy",
        minutes: MINUTES[pick(MINUTES.length, 4)],
        ageSeconds,
    };
}

function formatAge(seconds: number) {
    if (seconds < 60) return `${seconds}s`;
    return `${Math.floor(seconds / 60)}m`;
}

// Mock live trade feed. Swap the interval for a websocket subscription once
// the trading backend exists.
export function LiveActivity({ creators }: { creators: Creator[] }) {
    const [events, setEvents] = useState<TradeEvent[]>(() =>
        creators.length === 0
            ? []
            : Array.from({ length: MAX_EVENTS }, (_, i) =>
                  makeEvent(creators, MAX_EVENTS - i, 8 + i * 23),
              ),
    );

    useEffect(() => {
        if (creators.length === 0) return;
        let next = MAX_EVENTS + 1;
        const id = setInterval(() => {
            setEvents((prev) => [
                makeEvent(creators, next++, 1),
                ...prev
                    .slice(0, MAX_EVENTS - 1)
                    .map((e) => ({ ...e, ageSeconds: e.ageSeconds + 4 })),
            ]);
        }, 4000);
        return () => clearInterval(id);
    }, [creators]);

    return (
        <section className="flex min-w-0 flex-col rounded-3xl border border-border bg-[#0D0D0F] p-5">
            <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#F5F7FA]">Live activity</h2>
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-[#22C55E]">
                    <span className="relative flex size-1.5">
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#22C55E] opacity-75" />
                        <span className="relative inline-flex size-1.5 rounded-full bg-[#22C55E]" />
                    </span>
                    Live
                </span>
            </div>

            <ul className="mt-3 flex-1 divide-y divide-border overflow-hidden">
                {events.map((event, i) => (
                    <li
                        key={event.id}
                        className={`flex items-center gap-3 py-2.5 ${
                            i === 0 ? "animate-in fade-in slide-in-from-top-2 duration-500" : ""
                        }`}
                    >
                        <img
                            src={event.creator.image}
                            alt=""
                            className="size-8 shrink-0 rounded-full object-cover"
                        />
                        <p className="min-w-0 flex-1 truncate text-xs text-[#8B9099]">
                            <span className="font-medium text-[#F5F7FA]">{event.buyer}</span>{" "}
                            <span
                                className={
                                    event.side === "buy" ? "text-[#22C55E]" : "text-[#EF4444]"
                                }
                            >
                                {event.side === "buy" ? "bought" : "sold"}
                            </span>{" "}
                            {event.minutes} min of{" "}
                            <Link
                                href={`/creator/${event.creator.username}`}
                                className="font-medium text-[#F5F7FA] hover:text-primary"
                            >
                                @{event.creator.username}
                            </Link>
                        </p>
                        <span className="shrink-0 text-[10px] tabular-nums text-[#555A63]">
                            {formatAge(event.ageSeconds)}
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}
