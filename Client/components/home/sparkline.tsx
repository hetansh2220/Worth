import { useId, useMemo } from "react";
import { getMockHistoricalData } from "@/data/chart-data";
import { parsePrice } from "@/components/home/utils";

type SparklineProps = {
    seed: string;
    price: string;
    change: number;
    className?: string;
    showArea?: boolean;
};

// Tiny trend line for cards and leaderboard rows. Uses the same seeded mock
// history as the full charts so a creator's line looks the same everywhere.
export function Sparkline({ seed, price, change, className = "", showArea = true }: SparklineProps) {
    const gradientId = useId();
    const isPositive = change >= 0;
    const color = isPositive ? "#22C55E" : "#EF4444";

    const { line, area } = useMemo(() => {
        const closes = getMockHistoricalData(seed, "1D", parsePrice(price), change).map(
            (c) => c.close,
        );
        const min = Math.min(...closes);
        const max = Math.max(...closes);
        const range = max - min || 1;
        const points = closes.map((v, i) => {
            const x = (i / (closes.length - 1)) * 100;
            const y = 28 - ((v - min) / range) * 24;
            return `${x.toFixed(2)},${y.toFixed(2)}`;
        });
        return {
            line: `M${points.join(" L")}`,
            area: `M0,32 L${points.join(" L")} L100,32 Z`,
        };
    }, [seed, price, change]);

    return (
        <svg
            viewBox="0 0 100 32"
            preserveAspectRatio="none"
            className={className}
            aria-hidden="true"
        >
            {showArea ? (
                <>
                    <defs>
                        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
                            <stop offset="100%" stopColor={color} stopOpacity="0" />
                        </linearGradient>
                    </defs>
                    <path d={area} fill={`url(#${gradientId})`} />
                </>
            ) : null}
            <path
                d={line}
                fill="none"
                stroke={color}
                strokeWidth="1.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
            />
        </svg>
    );
}
