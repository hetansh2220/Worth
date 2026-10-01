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
    /**
     * "compact" shrinks the image, type and spacing for dense rows;
     * "responsive" is compact on phones and default from sm up.
     */
    size?: "default" | "compact" | "responsive";
    className?: string;
    /** Overrides the image's aspect ratio class, e.g. "aspect-[3/2]". */
    imageAspect?: string;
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

// Size-dependent classes. "responsive" is compact on phones and default from sm up;
// every class is spelled out in full so Tailwind can detect it.
const sizeStyles = {
    default: {
        card: "rounded-[28px] p-2",
        imageWrap: "rounded-[22px]",
        image: "aspect-[1/0.85]",
        rating: "left-3 top-3 px-3 py-1.5 text-sm",
        body: "px-2 pb-2 pt-4",
        name: "text-base",
        badge: "size-4",
        username: "mt-1 text-xs",
        description: "h-10 text-sm leading-5",
        divider: "my-4",
        price: "text-base",
        unit: "text-sm",
        change: "text-sm",
        button: "mt-4",
    },
    compact: {
        card: "rounded-[22px] p-1.5",
        imageWrap: "rounded-[17px]",
        image: "aspect-[16/10]",
        rating: "left-2 top-2 px-2 py-0.5 text-[11px]",
        body: "px-1.5 pb-1.5 pt-3",
        name: "text-sm",
        badge: "size-3.5",
        username: "mt-0.5 text-[11px]",
        description: "h-8 text-xs leading-4",
        divider: "my-3",
        price: "text-sm",
        unit: "text-xs",
        change: "text-xs",
        button: "mt-3 h-8 text-xs",
    },
    responsive: {
        card: "rounded-[22px] p-1.5 sm:rounded-[28px] sm:p-2",
        imageWrap: "rounded-[17px] sm:rounded-[22px]",
        image: "aspect-[16/10] sm:aspect-[1/0.85]",
        rating: "left-2 top-2 px-2 py-0.5 text-[11px] sm:left-3 sm:top-3 sm:px-3 sm:py-1.5 sm:text-sm",
        body: "px-1.5 pb-1.5 pt-3 sm:px-2 sm:pb-2 sm:pt-4",
        name: "text-sm sm:text-base",
        badge: "size-3.5 sm:size-4",
        username: "mt-0.5 text-[11px] sm:mt-1 sm:text-xs",
        description: "h-8 text-xs leading-4 sm:h-10 sm:text-sm sm:leading-5",
        divider: "my-3 sm:my-4",
        price: "text-sm sm:text-base",
        unit: "text-xs sm:text-sm",
        change: "text-xs sm:text-sm",
        button: "mt-3 h-8 text-xs sm:mt-4 sm:h-10 sm:text-sm",
    },
};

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
    imageAspect,
}: CreatorCardProps) {
    const isPositive = change >= 0;
    const styles = sizeStyles[size];
    const cleanUsername = username.replace(/^@/, "");
    const href = `/creator/${cleanUsername}`;

    return (
        <div
            className={`relative flex flex-col overflow-hidden border border-border bg-card ${styles.card} ${
                className || "w-[300px] shrink-0"
            }`}
        >
            {/* Whole card links to the profile; the Buy button sits above this layer. */}
            <Link href={href} aria-label={`View ${name}`} className="absolute inset-0 z-0" />

            {/* pointer-events-none so clicks on the image fall through to the card link */}
            <div className={`pointer-events relative overflow-hidden ${styles.imageWrap}`}>
                <img
                    src={image}
                    alt={name}
                    className={`w-full h-full ${imageAspect ?? styles.image}`}
                />

                <div className={`absolute rounded-full bg-black/60 font-medium text-white ${styles.rating}`}>
                    ★ {rating.toFixed(2)}
                </div>
            </div>

            <div className={`flex flex-1 flex-col ${styles.body}`}>
                <div className="flex min-w-0 items-center gap-1.5">
                    <h3 className={`truncate font-semibold text-[#F5F7FA] ${styles.name}`}>{name}</h3>
                    <BadgeCheck className={`shrink-0 text-primary ${styles.badge}`} />
                </div>

                <p className={`truncate text-muted-foreground ${styles.username}`}>@{cleanUsername}</p>

                <p className={`mt-1 line-clamp-2 text-muted-foreground ${styles.description}`}>
                    {description}
                </p>

                <div className={`border-t border-border ${styles.divider}`} />

                <div className="flex items-center justify-between gap-2">
                    <p className={`min-w-0 truncate font-semibold text-[#F5F7FA] ${styles.price}`}>
                        {price}
                        <span className={`ml-1 font-normal text-muted-foreground ${styles.unit}`}>/min</span>
                    </p>
                    <p
                        className={`shrink-0 font-medium ${styles.change} ${
                            isPositive ? "text-green-500" : "text-red-500"
                        }`}
                    >
                        {isPositive ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
                    </p>
                </div>

                <Link
                    href={href}
                    className={buttonVariants({
                        className: `relative z-10 w-full ${styles.button}`,
                    })}
                >
                    Buy time
                </Link>
            </div>
        </div>
    );
}
