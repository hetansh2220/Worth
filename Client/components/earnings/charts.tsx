"use client";

import { useId, useState } from "react";

type BarChartProps = {
    data: { label: string; value: number }[];
    formatValue: (value: number) => string;
    className?: string;
};

// Minimal bar chart: bars scale to the max value, empty buckets show a stub,
// and hovering/focusing a bar shows its label and value above the chart.
export function BarChart({ data, formatValue, className = "" }: BarChartProps) {
    const [activeIndex, setActiveIndex] = useState<number | null>(null);
    const max = Math.max(...data.map((d) => d.value), 0) || 1;
    const active = activeIndex !== null ? data[activeIndex] : null;

    return (
        <div className={className}>
            <p className="h-4 text-[11px] tabular-nums text-[#8B9099]" aria-live="polite">
                {active ? `${active.label} · ${formatValue(active.value)}` : ""}
            </p>

            <div
                className="mt-1 flex h-full min-h-0 items-end gap-[3px] sm:gap-1.5"
                onPointerLeave={() => setActiveIndex(null)}
            >
                {data.map((d, i) => {
                    const height = d.value > 0 ? Math.max((d.value / max) * 100, 4) : 2;
                    const dimmed = activeIndex !== null && activeIndex !== i;
                    return (
                        <button
                            key={`${d.label}-${i}`}
                            type="button"
                            aria-label={`${d.label}: ${formatValue(d.value)}`}
                            onPointerEnter={() => setActiveIndex(i)}
                            onFocus={() => setActiveIndex(i)}
                            onBlur={() => setActiveIndex(null)}
                            className="flex h-full min-w-0 flex-1 items-end rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-primary/60"
                        >
                            <span
                                className={`block w-full rounded-t-[3px] transition-opacity ${
                                    d.value > 0 ? "bg-primary" : "bg-[#24262B]"
                                } ${dimmed ? "opacity-40" : ""}`}
                                style={{ height: `${height}%` }}
                            />
                        </button>
                    );
                })}
            </div>

            <div className="mt-2 flex justify-between text-[10px] text-[#8B9099]">
                <span>{data[0]?.label}</span>
                <span>{data[data.length - 1]?.label}</span>
            </div>
        </div>
    );
}

type LineChartProps = {
    values: number[];
    startLabel?: string;
    endLabel?: string;
    className?: string;
};

// Small area/line chart for cumulative series (e.g. total holders).
export function LineChart({ values, startLabel, endLabel, className = "" }: LineChartProps) {
    const gradientId = useId();
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const points = values.map((v, i) => {
        const x = values.length > 1 ? (i / (values.length - 1)) * 100 : 50;
        const y = 36 - ((v - min) / range) * 32;
        return `${x.toFixed(2)},${y.toFixed(2)}`;
    });
    const line = points.join(" ");

    return (
        <div className={className}>
            <svg
                viewBox="0 0 100 40"
                preserveAspectRatio="none"
                className="h-full w-full overflow-visible"
                aria-hidden="true"
            >
                <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <polygon points={`0,40 ${line} 100,40`} fill={`url(#${gradientId})`} />
                <polyline
                    points={line}
                    fill="none"
                    stroke="var(--primary)"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                    strokeLinejoin="round"
                />
            </svg>
            {startLabel || endLabel ? (
                <div className="mt-2 flex justify-between text-[10px] text-[#8B9099]">
                    <span>{startLabel}</span>
                    <span>{endLabel}</span>
                </div>
            ) : null}
        </div>
    );
}
