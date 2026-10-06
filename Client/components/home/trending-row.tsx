"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type TrendingRowProps = {
    title: string;
    subtitle?: string;
    icon?: ReactNode;
    children: ReactNode;
};

// Horizontally scrolling, snap-aligned row of cards. The scrollbar is hidden, so
// from sm up there are arrow buttons, and the edges fade while more cards are off-screen.
export function TrendingRow({ title, subtitle, icon, children }: TrendingRowProps) {
    const scrollerRef = useRef<HTMLDivElement>(null);
    const [canPrev, setCanPrev] = useState(false);
    const [canNext, setCanNext] = useState(false);

    const updateEdges = useCallback(() => {
        const el = scrollerRef.current;
        if (!el) return;
        setCanPrev(el.scrollLeft > 4);
        setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    }, []);

    useEffect(() => {
        const el = scrollerRef.current;
        if (!el) return;
        const observer = new ResizeObserver(updateEdges);
        observer.observe(el);
        el.addEventListener("scroll", updateEdges, { passive: true });
        return () => {
            observer.disconnect();
            el.removeEventListener("scroll", updateEdges);
        };
    }, [updateEdges]);

    const scrollByPage = (direction: 1 | -1) => {
        const el = scrollerRef.current;
        if (!el) return;
        el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: "smooth" });
    };

    const fadeMask =
        canPrev && canNext
            ? "sm:[mask-image:linear-gradient(to_right,transparent,black_3rem,black_calc(100%-3rem),transparent)]"
            : canNext
              ? "sm:[mask-image:linear-gradient(to_right,black_calc(100%-3rem),transparent)]"
              : canPrev
                ? "sm:[mask-image:linear-gradient(to_right,transparent,black_3rem)]"
                : "";

    const arrowClass =
        "flex size-8 items-center justify-center rounded-full border border-border bg-[#0D0D0F] text-[#8B9099] transition-colors hover:border-primary/40 hover:text-[#F5F7FA] disabled:pointer-events-none disabled:opacity-35";

    return (
        <section className="min-w-0">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    {icon}
                    <div>
                        <h2 className="text-base font-semibold tracking-tight text-[#F5F7FA]">
                            {title}
                        </h2>
                        {subtitle ? <p className="text-xs text-[#8B9099]">{subtitle}</p> : null}
                    </div>
                </div>

                {canPrev || canNext ? (
                    <div className="hidden items-center gap-2 sm:flex">
                        <button
                            type="button"
                            onClick={() => scrollByPage(-1)}
                            disabled={!canPrev}
                            aria-label="Scroll left"
                            className={arrowClass}
                        >
                            <ChevronLeft className="size-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => scrollByPage(1)}
                            disabled={!canNext}
                            aria-label="Scroll right"
                            className={arrowClass}
                        >
                            <ChevronRight className="size-4" />
                        </button>
                    </div>
                ) : null}
            </div>

            <div
                ref={scrollerRef}
                className={`-mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden [&>*]:snap-start ${fadeMask}`}
            >
                {children}
            </div>
        </section>
    );
}
