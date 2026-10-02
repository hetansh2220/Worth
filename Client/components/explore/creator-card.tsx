"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { BadgeCheck, Star } from "lucide-react";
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
    /**
     * "stacked": photo on top, details below (default).
     * "overlay": photo fills the whole card and the details sit on a dark fade at the
     * bottom, so the card stays short. Always responsive; `size` is ignored.
     */
    variant?: "stacked" | "overlay";
    className?: string;
    /** Overrides the image's aspect ratio class, e.g. "aspect-[3/2]". */
    imageAspect?: string;
};

// Responsive grid for creator cards: two columns on phones (pair with size="compact"
// or "responsive"), then a column is added whenever every card can stay at least
// 220px wide (2 on small tablets, 3 on tablets, 4 on laptops, 5+ on wide desktops).
export function CreatorCardGrid({
    children,
    className = "",
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={`grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] sm:gap-4 ${className}`}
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
        image: "aspect-square",
        rating: "left-3 top-3 gap-1.5 py-2 pl-2.5 pr-3 text-sm",
        body: "px-2 pb-1 pt-2.5",
        name: "text-[15px]",
        badge: "size-4",
        description: "mt-0.5 h-9 text-[13px] leading-[18px]",
        divider: "my-2.5",
        price: "text-[15px]",
        unit: "text-[13px]",
        change: "text-[13px]",
        button: "mt-2.5 h-9 text-sm",
    },
    compact: {
        card: "rounded-[22px] p-1.5",
        imageWrap: "rounded-[17px]",
        image: "aspect-square",
        rating: "left-2 top-2 gap-1 py-1.5 pl-2 pr-2.5 text-xs",
        body: "px-1 pb-0.5 pt-1.5",
        name: "text-[13px]",
        badge: "size-3.5",
        description: "mt-1 h-7 text-[11px] leading-[14px]",
        divider: "my-1.5",
        price: "text-[13px]",
        unit: "text-[11px]",
        change: "text-[11px]",
        button: "mt-1.5 h-7 text-[11px]",
    },
    responsive: {
        card: "rounded-[22px] p-1.5 sm:rounded-[28px] sm:p-2",
        imageWrap: "rounded-[17px] sm:rounded-[22px]",
        image: "aspect-square",
        rating: "left-2 top-2 gap-1 py-1.5 pl-2 pr-2.5 text-xs sm:left-3 sm:top-3 sm:gap-1.5 sm:py-2 sm:pl-2.5 sm:pr-3 sm:text-sm",
        body: "px-1 pb-0.5 pt-1.5 sm:px-2 sm:pb-1 sm:pt-2.5",
        name: "text-[13px] sm:text-[15px]",
        badge: "size-3.5 sm:size-4",
        description: "h-7 text-[11px] leading-[14px] sm:mt-0.5 sm:h-9 sm:text-[13px] sm:leading-[18px]",
        divider: "my-1.5 sm:my-2.5",
        price: "text-[13px] sm:text-[15px]",
        unit: "text-[11px] sm:text-[13px]",
        change: "text-[11px] sm:text-[13px]",
        button: "mt-1.5 h-7 text-[11px] sm:mt-2.5 sm:h-9 sm:text-sm",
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
    variant = "stacked",
    className = "",
    imageAspect,
}: CreatorCardProps) {
    if (variant === "overlay") {
        return (
            <OverlayCreatorCard
                name={name}
                username={username}
                image={image}
                rating={rating}
                price={price}
                change={change}
                description={description}
                className={className}
            />
        );
    }

    const isPositive = change >= 0;
    const styles = sizeStyles[size];
    const cleanUsername = username.replace(/^@/, "");
    const href = `/creator/${cleanUsername}`;

    return (
        <div
            className={`relative flex flex-col overflow-hidden border border-border bg-card has-[>a:focus-visible]:ring-2 has-[>a:focus-visible]:ring-primary/60 ${styles.card} ${
                className || "w-[300px] shrink-0"
            }`}
        >
            {/* Whole card links to the profile; the Buy button sits above this layer. */}
            <Link
                href={href}
                aria-label={`View ${name} (@${cleanUsername})`}
                className="absolute inset-0 z-0 outline-none"
            />

            {/* Square frame to match square profile photos, so they show whole and edge to edge.
                Any other shape is still shown whole (object-contain); a blurred copy of the same
                photo fills the spare edges so there are never empty bars. pointer-events-none lets clicks reach the card link. */}
            <div
                className={`pointer-events-none relative isolate overflow-hidden bg-[#151518] ${styles.imageWrap} ${
                    imageAspect ?? styles.image
                }`}
            >
                <img
                    src={image}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 size-full scale-125 object-cover opacity-70 blur-xl"
                />
                <img
                    src={image}
                    alt={name}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="absolute inset-0 size-full object-contain"
                />

                {/* Mid-grey glass: dark enough for white text on bright photos, light enough (plus the
                thin light ring) to stand out on black ones. */}
                <div className={`absolute flex items-center rounded-full bg-[#3A3B40]/70 font-medium leading-none tabular-nums text-white shadow-[0_2px_8px_rgba(0,0,0,0.25)] ring-1 ring-white/20 backdrop-blur-md ${styles.rating}`}>
                    <Star className="size-[1.05em] fill-white text-white" />
                    {rating.toFixed(1)}
                </div>
            </div>

            <div className={`flex flex-1 flex-col ${styles.body}`}>
                <div className="flex min-w-0 items-center gap-1.5">
                    <h3 className={`truncate font-semibold text-[#F5F7FA] ${styles.name}`}>{name}</h3>
                    <BadgeCheck className={`shrink-0 text-primary ${styles.badge}`} />
                </div>

                <p className={`line-clamp-2 text-muted-foreground ${styles.description}`}>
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

// Full-bleed variant: the photo fills the card; a spacer reserves the clear top part of
// the photo, and the details are pulled up over a dark fade at the bottom.
function OverlayCreatorCard({
    name,
    username,
    image,
    rating,
    price,
    change,
    description,
    className = "",
}: Omit<CreatorCardProps, "size" | "variant" | "imageAspect">) {
    const isPositive = change >= 0;
    const cleanUsername = username.replace(/^@/, "");
    const href = `/creator/${cleanUsername}`;
    // Compact cards show the first name only; the full name stays in the link label.
    const firstName = name.trim().split(/\s+/)[0] || name;

    return (
        <div
            className={`relative isolate flex flex-col overflow-hidden rounded-[22px] border border-border bg-[#0D0D0F] has-[>a:focus-visible]:ring-2 has-[>a:focus-visible]:ring-primary/60 sm:rounded-[26px] ${
                className || "w-[240px] shrink-0"
            }`}
        >
            <img
                src={image}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                draggable={false}
                // A full-width square pinned to the top: square profile photos show edge to edge
                // with no side cropping, and the card keeps its size.
                className="pointer-events-none absolute inset-x-0 top-0 -z-10 aspect-square w-full object-cover object-top"
            />
            {/* Clear over most of the photo, then fading into the card colour behind the text;
                fully opaque by the photo's bottom edge so the seam never shows. */}
            <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-black/0 from-35% via-[#0D0D0F]/85 via-55% to-[#0D0D0F] to-70%" />

            {/* Whole card links to the profile; the Buy button sits above this layer. */}
            <Link
                href={href}
                aria-label={`View ${name} (@${cleanUsername})`}
                className="absolute inset-0 z-0 outline-none"
            />

            {/* Mid-grey glass: dark enough for white text on bright photos, light enough (plus the
                thin light ring) to stand out on black ones. */}
            <div className="pointer-events-none absolute right-2 top-2 flex items-center gap-1 py-1 pl-2 pr-2.5 text-xs rounded-full bg-[#3A3B40]/70 font-medium leading-none tabular-nums text-white shadow-[0_2px_8px_rgba(0,0,0,0.25)] ring-1 ring-white/20 backdrop-blur-md sm:right-3 sm:top-3 sm:gap-1.5 sm:py-1.5 sm:pl-2.5 sm:pr-3 sm:text-sm">
                <Star className="size-3 fill-white text-white sm:size-3.5" />
                {rating.toFixed(1)}
            </div>

            {/* Reserves the clear part of the photo. */}
            <div aria-hidden="true" className="aspect-[4/3]" />

            <div className="pointer-events-none relative -mt-7 flex flex-1 flex-col px-2.5 pb-2.5 sm:-mt-10 sm:px-3 sm:pb-3">
                <div className="flex min-w-0 items-center gap-1.5">
                    <h3 className="truncate text-sm font-semibold tracking-tight text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] sm:text-base">
                        {firstName}
                    </h3>
                    <BadgeCheck className="size-3.5 shrink-0 fill-primary text-[#0D0D0F] sm:size-[18px]" />
                </div>

                <p className="mt-0.5 line-clamp-2 text-[11px] leading-[14px] text-[#B4B8BF] sm:text-[13px] sm:leading-[18px]">
                    {description}
                </p>

                <div className="mt-auto flex items-center justify-between gap-2 pt-1.5 sm:pt-2">
                    <p className="min-w-0 truncate text-sm font-semibold tabular-nums text-[#F5F7FA] sm:text-base">
                        {price}
                        <span className="ml-1 text-xs font-normal text-[#8B9099] sm:text-sm">/min</span>
                    </p>
                    <p
                        className={`shrink-0 text-xs font-medium tabular-nums sm:text-sm ${
                            isPositive ? "text-[#22C55E]" : "text-[#EF4444]"
                        }`}
                    >
                        {isPositive ? "▲ +" : "▼ "}
                        {Math.abs(change).toFixed(2)}%
                    </p>
                </div>

                <Link
                    href={href}
                    className={buttonVariants({
                        className:
                            "pointer-events-auto relative z-10 mt-2 h-8 w-full rounded-xl text-xs font-semibold sm:mt-2.5 sm:h-9 sm:text-sm",
                    })}
                >
                    Buy time
                </Link>
            </div>
        </div>
    );
}
