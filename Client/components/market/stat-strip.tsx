import type { ReactNode } from "react";

export type Stat = {
    label: string;
    value: ReactNode;
    hint?: ReactNode;
    valueClassName?: string;
};

// One bordered strip with hairline dividers instead of a box per stat.
// gap-px over a border-colored background draws the dividers at every
// breakpoint; an odd last cell spans the remaining width on small screens.
export function StatStrip({ stats, className = "" }: { stats: Stat[]; className?: string }) {
    const lgCols =
        stats.length >= 5 ? "lg:grid-cols-5" : stats.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3";
    const isOdd = stats.length % 2 === 1;

    return (
        <div
            className={`grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border ${lgCols} ${className}`}
        >
            {stats.map((stat, i) => (
                <div
                    key={stat.label}
                    className={`min-w-0 bg-background px-4 py-3.5 sm:px-5 sm:py-4 ${
                        isOdd && i === stats.length - 1 ? "col-span-2 lg:col-span-1" : ""
                    }`}
                >
                    <p className="truncate text-xs text-[#8B9099]">{stat.label}</p>
                    <p
                        className={`mt-1 truncate text-base font-semibold tabular-nums tracking-tight sm:text-lg ${
                            stat.valueClassName ?? "text-[#F5F7FA]"
                        }`}
                    >
                        {stat.value}
                    </p>
                    {stat.hint ? (
                        <p className="mt-0.5 truncate text-[11px] text-[#8B9099]">{stat.hint}</p>
                    ) : null}
                </div>
            ))}
        </div>
    );
}
