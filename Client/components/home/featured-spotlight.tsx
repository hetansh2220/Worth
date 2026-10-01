"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, ChevronLeft, ChevronRight, Clock, Star } from "lucide-react";
import type { Creator } from "@/data/creators";
import { buttonVariants } from "@/components/ui/button";
import { Sparkline } from "@/components/home/sparkline";
import { formatChange } from "@/components/home/utils";

const ROTATE_MS = 7000;

// Hero spotlight: one featured creator at a time, auto-rotating, with manual
// arrows and dots. Rotation pauses while the pointer is over it.
export function FeaturedSpotlight({ creators }: { creators: Creator[] }) {
    const [index, setIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const count = creators.length;

    useEffect(() => {
        if (isPaused || count < 2) return;
        const id = setInterval(() => setIndex((i) => (i + 1) % count), ROTATE_MS);
        return () => clearInterval(id);
    }, [isPaused, count]);

    if (count === 0) return null;
    const creator = creators[index];
    const isPositive = creator.change >= 0;

    const go = (delta: number) => setIndex((i) => (i + delta + count) % count);

    return (
        <section
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="relative isolate overflow-hidden rounded-3xl border border-border bg-[#0D0D0F]"
        >
            {/* Blurred portrait as ambient backdrop */}
            <img
                key={`bg-${creator.username}`}
                src={creator.image}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 -z-10 size-full scale-125 object-cover opacity-25 blur-3xl animate-in fade-in duration-700"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0D0D0F] via-[#0D0D0F]/90 to-[#0D0D0F]/60" />
            <div className="absolute -right-24 -top-24 -z-10 size-72 rounded-full bg-primary/15 blur-3xl" />

            <div
                key={creator.username}
                className="grid gap-6 p-5 animate-in fade-in slide-in-from-bottom-2 duration-500 sm:p-7 md:grid-cols-[auto_minmax(0,1fr)] md:items-center md:gap-8 lg:p-9"
            >
                <Link
                    href={`/creator/${creator.username}`}
                    className="relative block size-28 shrink-0 overflow-hidden rounded-3xl border border-white/10 shadow-2xl sm:size-36 lg:size-44"
                >
                    <img
                        src={creator.image}
                        alt={creator.name}
                        className="size-full object-cover"
                    />
                </Link>

                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
                            <span className="relative flex size-1.5">
                                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                                <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
                            </span>
                            Featured
                        </span>
                        {creator.category ? (
                            <span className="rounded-full border border-border bg-[#151518]/80 px-2.5 py-0.5 text-[11px] font-medium text-[#8B9099]">
                                {creator.category}
                            </span>
                        ) : null}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                        <h2 className="truncate text-2xl font-semibold tracking-tight text-[#F5F7FA] sm:text-3xl lg:text-4xl">
                            {creator.name}
                        </h2>
                        <BadgeCheck className="size-5 shrink-0 text-primary sm:size-6" />
                    </div>
                    <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#8B9099]">
                        {creator.description}
                    </p>

                    <div className="mt-5 flex flex-wrap items-end gap-x-8 gap-y-4">
                        <div>
                            <p className="text-[11px] uppercase tracking-wider text-[#8B9099]">
                                Price
                            </p>
                            <p className="mt-0.5 text-2xl font-bold tracking-tight text-[#F5F7FA]">
                                {creator.price}
                                <span className="ml-1 text-xs font-normal text-[#8B9099]">/min</span>
                            </p>
                        </div>
                        <div>
                            <p className="text-[11px] uppercase tracking-wider text-[#8B9099]">
                                24h
                            </p>
                            <p
                                className={`mt-0.5 text-lg font-semibold ${
                                    isPositive ? "text-[#22C55E]" : "text-[#EF4444]"
                                }`}
                            >
                                {formatChange(creator.change)}
                            </p>
                        </div>
                        <div className="hidden sm:block">
                            <p className="text-[11px] uppercase tracking-wider text-[#8B9099]">
                                Rating
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-lg font-semibold text-[#F5F7FA]">
                                <Star className="size-4 fill-amber-400 text-amber-400" />
                                {creator.rating.toFixed(2)}
                            </p>
                        </div>
                        <Sparkline
                            seed={creator.username}
                            price={creator.price}
                            change={creator.change}
                            className="hidden h-12 w-40 lg:block"
                        />
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        <Link
                            href={`/creator/${creator.username}`}
                            className={buttonVariants({ className: "h-10 px-5" })}
                        >
                            <Clock className="mr-1.5 size-4" />
                            Buy time
                        </Link>
                        <Link
                            href={`/creator/${creator.username}`}
                            className={buttonVariants({
                                variant: "outline",
                                className: "h-10 px-5",
                            })}
                        >
                            View profile
                        </Link>
                    </div>
                </div>
            </div>

            {count > 1 ? (
                <div className="absolute bottom-5 right-5 flex items-center gap-3 sm:bottom-7 sm:right-7">
                    <div className="hidden items-center gap-1.5 sm:flex">
                        {creators.map((c, i) => (
                            <button
                                key={c.username}
                                type="button"
                                onClick={() => setIndex(i)}
                                aria-label={`Show ${c.name}`}
                                className={`h-1.5 rounded-full transition-all ${
                                    i === index ? "w-6 bg-primary" : "w-1.5 bg-white/25 hover:bg-white/50"
                                }`}
                            />
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={() => go(-1)}
                        aria-label="Previous featured creator"
                        className="flex size-8 items-center justify-center rounded-full border border-border bg-[#0D0D0F]/80 text-[#8B9099] backdrop-blur transition-colors hover:border-primary/40 hover:text-[#F5F7FA]"
                    >
                        <ChevronLeft className="size-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => go(1)}
                        aria-label="Next featured creator"
                        className="flex size-8 items-center justify-center rounded-full border border-border bg-[#0D0D0F]/80 text-[#8B9099] backdrop-blur transition-colors hover:border-primary/40 hover:text-[#F5F7FA]"
                    >
                        <ChevronRight className="size-4" />
                    </button>
                </div>
            ) : null}
        </section>
    );
}
