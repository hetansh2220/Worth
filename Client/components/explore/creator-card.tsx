"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export type CreatorCardProps = {
    name: string;
    username: string;
    image: string;
    rating: number;
    price: string;
    change: number;
    description: string;
    category?: string;
    /** "compact" shrinks the image, type and spacing for dense rows. */
    size?: "default" | "compact";
    className?: string;
};

// Responsive grid for creator cards: columns are added only when each card
// can stay at least ~220px (240px on desktop) wide, so cards never get narrow.
export function CreatorCardGrid({
    children,
    className = "",
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={`grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-3.5 sm:gap-4 lg:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] lg:gap-4.5 ${className}`}
        >
            {children}
        </div>
    );
}

export function CreatorCard({
    name,
    username,
    image,
    rating,
    price,
    change,
    description,
    size = "default",
    className = "",
}: CreatorCardProps) {
    const isPositive = change >= 0;
    const compact = size === "compact";
    const cleanUsername = username.replace(/^@/, "");
    const href = `/creator/${cleanUsername}`;

    return (
        <div
            className={`relative flex flex-col overflow-hidden border border-border bg-card ${
                compact ? "rounded-[22px] p-1.5" : "rounded-[28px] p-2"
            } ${
                className || "w-[300px] shrink-0"
            }`}
        >
            {/* Whole card links to the profile; the Buy button sits above this layer. */}
            <Link href={href} aria-label={`View ${name}`} className="absolute inset-0 z-0" />

            {/* pointer-events-none so clicks on the image fall through to the card link */}
            <div
                className={`pointer-events-none relative overflow-hidden ${
                    compact ? "rounded-[17px]" : "rounded-[22px]"
                }`}
            >
                <img
                    src={image}
                    alt={name}
                    className={`w-full object-cover ${compact ? "aspect-[16/10]" : "aspect-[1/0.85]"}`}
                />

                <div
                    className={`absolute rounded-full bg-black/60 font-medium text-white ${
                        compact ? "left-2 top-2 px-2 py-0.5 text-[11px]" : "left-3 top-3 px-3 py-1.5 text-sm"
                    }`}
                >
                    ★ {rating.toFixed(2)}
                </div>
            </div>

            <div className={`flex flex-1 flex-col ${compact ? "px-1.5 pb-1.5 pt-3" : "px-2 pb-2 pt-4"}`}>
                <div className="flex min-w-0 items-center gap-1.5">
                    <h3
                        className={`truncate font-semibold text-[#F5F7FA] ${
                            compact ? "text-sm" : "text-base"
                        }`}
                    >
                        {name}
                    </h3>
                    <BadgeCheck className={`shrink-0 text-primary ${compact ? "size-3.5" : "size-4"}`} />
                </div>

                <p
                    className={`truncate text-muted-foreground ${
                        compact ? "mt-0.5 text-[11px]" : "mt-1 text-xs"
                    }`}
                >
                    @{cleanUsername}
                </p>

                <p
                    className={`mt-1 line-clamp-2 text-muted-foreground ${
                        compact ? "h-8 text-xs leading-4" : "h-10 text-sm leading-5"
                    }`}
                >
                    {description}
                </p>

                <div className={`border-t border-border ${compact ? "my-3" : "my-4"}`} />

                <div className="flex items-center justify-between gap-2">
                    <p
                        className={`min-w-0 truncate font-semibold text-[#F5F7FA] ${
                            compact ? "text-sm" : "text-base"
                        }`}
                    >
                        {price}
                        <span
                            className={`ml-1 font-normal text-muted-foreground ${
                                compact ? "text-xs" : "text-sm"
                            }`}
                        >
                            /min
                        </span>
                    </p>
                    <p
                        className={`shrink-0 font-medium ${compact ? "text-xs" : "text-sm"} ${
                            isPositive ? "text-green-500" : "text-red-500"
                        }`}
                    >
                        {isPositive ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
                    </p>
                </div>

                <Link
                    href={href}
                    className={buttonVariants({
                        className: `relative z-10 w-full ${compact ? "mt-3 h-8 text-xs" : "mt-4"}`,
                    })}
                >
                    Buy time
                </Link>
            </div>
        </div>
    );
}
