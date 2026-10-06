"use client";

import Link from "next/link";
import { BadgeCheck, Hourglass, Star } from "lucide-react";

import type { Creator } from "@/data/creators";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

const TriangleUp = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 10 10" className={className} aria-hidden="true">
        <path d="M5 2L10 8H0Z" fill="currentColor" />
    </svg>
);

const TriangleDown = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 10 10" className={className} aria-hidden="true">
        <path d="M5 8L10 2H0Z" fill="currentColor" />
    </svg>
);

type CreatorCardProps = Creator & {
    className?: string;
    size?: "default" | "compact";
    variant?: "overlay" | "default";
};

type CreatorCardGridProps = {
    children: React.ReactNode;
    className?: string;
};

function formatChange(value: number) {
    const sign = value >= 0 ? "+" : "";
    return `${sign}${value.toFixed(2)}%`;
}

export function CreatorCardGrid({ children, className }: CreatorCardGridProps) {
    return (
        <div
            className={cn(
                "grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(220px,252px))] justify-center gap-3 sm:gap-4",
                className,
            )}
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
    className,
    size = "default",
}: CreatorCardProps) {
    const router = useRouter();
    const isCompact = size === "compact";
    const isPositive = change >= 0;
    const href = `/creator/${username}`;
    const defaultSizing = className
        ? ""
        : isCompact
          ? "w-full max-w-[204px] shrink-0"
          : "w-full max-w-[252px] shrink-0";

    return (
        <article
            className={cn(
                "group relative flex min-w-0 flex-col overflow-hidden rounded-[20px] border border-[#24262B]/80 bg-[#141416] text-[#F5F7FA]",
                isCompact ? "h-full p-1.5" : "h-full p-1",
                defaultSizing,
                className,
            )}
        >
            <Link
                href={href}
                aria-label={`View ${name}`}
                className={cn(
                    "relative block w-full shrink-0 overflow-hidden rounded-[16px] bg-[#0D0D0F]",
                    isCompact ? "aspect-[1.16/1]" : "aspect-[1.22/1]",
                )}
            >
                <img
                    src={image}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="size-full select-none object-cover object-center transition-transform duration-500"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/18 to-transparent" />
                <div className="absolute left-2.5 top-2.5 inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0D0D0F]/62 px-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_rgba(0,0,0,0.28)] backdrop-blur-md">
                    <Star className="size-3.5 fill-white text-white" />
                    <span className="tabular-nums">{rating.toFixed(1)}</span>
                </div>
            </Link>

            <div
                className={cn(
                    "flex min-h-0 flex-1 flex-col",
                    isCompact ? "px-1 pt-2.5" : "px-2 pt-3",
                )}
            >
                <div className="min-w-0 flex-1">
                    <Link
                        href={href}
                        className="inline-flex max-w-full items-center gap-1.5"
                    >
                        <h3
                            className={cn(
                                "truncate font-semibold tracking-tight text-[#F5F7FA]",
                                isCompact ? "text-sm" : "text-base",
                            )}
                        >
                            {name}
                        </h3>
                        <BadgeCheck className="size-4 shrink-0 fill-[#1d9bf0] text-[#141416]" />
                    </Link>
                    <p
                        className={cn(
                            "mt-1.5 overflow-hidden leading-relaxed text-[#A9ADB5] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2]",
                            isCompact ? "text-[11px]" : "text-[13px]",
                        )}
                    >
                        {description}
                    </p>
                </div>

                <div
                    className={cn(
                        "mt-3 shrink-0 border-t border-[#2A2D33]",
                        isCompact ? "pt-2.5" : "pt-3",
                    )}
                >
                    <div className="flex items-end justify-between gap-3">
                        <div className="min-w-0">
                            <p
                                className={cn(
                                    "font-bold tabular-nums tracking-tight text-[#F5F7FA]",
                                    isCompact ? "text-sm" : "text-base",
                                )}
                            >
                                {price}
                                <span className="ml-1 text-xs font-medium text-[#A9ADB5]">
                                    /min
                                </span>
                            </p>
                        </div>
                        <div
                            className={cn(
                                "flex shrink-0 items-center gap-1 text-xs font-bold tabular-nums",
                                isPositive
                                    ? "text-[#35F56D]"
                                    : "text-[#FF5A62]",
                            )}
                        >
                            {isPositive ? (
                                <TriangleUp className="size-2.5" />
                            ) : (
                                <TriangleDown className="size-2.5" />
                            )}
                            {formatChange(change)}
                        </div>
                    </div>

                    <Button
                        onClick={() => router.push(href)}
                        className={cn(
                            "m-auto mt-2 mb-3 w-full font-semibold",
                            isCompact ? "h-9 text-xs" : "h-10 text-sm",
                        )}
                    >
                        Buy time
                    </Button>
                </div>
            </div>
        </article>
    );
}

export default CreatorCard;
