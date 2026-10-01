import Link from "next/link";
import type { Creator } from "@/data/creators";
import { formatChange } from "@/components/home/utils";

// Scrolling tape of live creator prices. The list is rendered twice so the
// marquee loops seamlessly; hovering pauses it.
export function PriceTicker({ creators }: { creators: Creator[] }) {
    const items = [...creators, ...creators];

    return (
        <div className="group relative overflow-hidden border-y border-border bg-[#0A0A0C]">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#0A0A0C] to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#0A0A0C] to-transparent" />

            <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
                {items.map((creator, i) => {
                    const isPositive = creator.change >= 0;
                    return (
                        <Link
                            key={`${creator.username}-${i}`}
                            href={`/creator/${creator.username}`}
                            aria-hidden={i >= creators.length}
                            tabIndex={i >= creators.length ? -1 : undefined}
                            className="flex shrink-0 items-center gap-2 border-r border-border px-5 py-2.5 text-xs transition-colors hover:bg-[#121316]"
                        >
                            <img
                                src={creator.image}
                                alt=""
                                className="size-5 rounded-full object-cover"
                            />
                            <span className="font-medium text-[#F5F7FA]">
                                @{creator.username}
                            </span>
                            <span className="text-[#8B9099]">{creator.price}</span>
                            <span
                                className={`font-medium ${
                                    isPositive ? "text-[#22C55E]" : "text-[#EF4444]"
                                }`}
                            >
                                {formatChange(creator.change)}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
