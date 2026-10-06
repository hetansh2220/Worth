"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { CandleData, ChartTimeframe } from "@/data/chart-data";

interface WorthChartProps {
    data: CandleData[];
    compact?: boolean;
    showVolume?: boolean;
    referencePrice?: number;
    timeframe?: ChartTimeframe;
    onTimeframeChange?: (tf: ChartTimeframe) => void;
    showTimeframeSelector?: boolean;
    ultraCompact?: boolean;
    // Stretch the plot to the container's height (the container must get its
    // height from the layout, e.g. via className). Text keeps its normal scale.
    fillHeight?: boolean;
    className?: string;
}

function generateSmoothPath(points: { x: number; y: number }[]): string {
    if (points.length === 0) return "";
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
    if (points.length === 2) {
        return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)} L ${points[1].x.toFixed(2)} ${points[1].y.toFixed(2)}`;
    }

    let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[Math.max(0, i - 1)];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[Math.min(points.length - 1, i + 2)];

        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;

        d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }
    return d;
}

function generateAreaPath(points: { x: number; y: number }[], bottomY: number): string {
    if (points.length === 0) return "";
    const linePath = generateSmoothPath(points);
    const first = points[0];
    const last = points[points.length - 1];
    return `${linePath} L ${last.x.toFixed(2)} ${bottomY.toFixed(2)} L ${first.x.toFixed(2)} ${bottomY.toFixed(2)} Z`;
}

export function WorthChart({
    data,
    compact = false,
    referencePrice,
    timeframe = "1D",
    onTimeframeChange,
    showTimeframeSelector = false,
    ultraCompact = false,
    fillHeight = false,
    className = "",
}: WorthChartProps) {
    const id = useId();
    const [hoverIndex, setHoverIndex] = useState<number | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [containerWidth, setContainerWidth] = useState(0);
    const [containerHeight, setContainerHeight] = useState(0);

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const observer = new ResizeObserver(([entry]) => {
            setContainerWidth(Math.round(entry.contentRect.width));
            setContainerHeight(Math.round(entry.contentRect.height));
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    // Below 640px the chart is drawn at its real pixel size so labels, the
    // price badge and the line stay legible instead of being scaled down.
    // At 640px and wider it scales up from the 640-unit base as before.
    const baseWidth = 640;
    const baseHeight = ultraCompact ? 120 : compact ? 160 : 220;
    const isNarrow = containerWidth > 0 && containerWidth < baseWidth;
    const width = isNarrow ? containerWidth : baseWidth;
    const fitsHeight = fillHeight && containerWidth > 0 && containerHeight > 0;
    const height = fitsHeight
        ? // Same units-per-pixel as the width, so the drawing fills the box undistorted.
          Math.max(100, Math.round((containerHeight * width) / containerWidth))
        : isNarrow
          ? Math.max(
                ultraCompact ? 100 : compact ? 130 : 170,
                Math.round((baseHeight * width) / baseWidth)
            )
          : baseHeight;
    const paddingLeft = 14;
    const paddingRight = 62;
    const paddingTop = 14;
    const paddingBottom = 24;
    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;
    const chartBottom = height - paddingBottom;

    const timeframes: ChartTimeframe[] = ["1D", "1W", "1M", "1Y"];

    const { minPrice, priceRange } = useMemo(() => {
        if (!data || data.length === 0) {
            return { minPrice: 0, maxPrice: 10, priceRange: 10 };
        }
        let min = data[0].close;
        let max = data[0].close;

        for (const c of data) {
            if (c.close < min) min = c.close;
            if (c.close > max) max = c.close;
        }

        if (referencePrice !== undefined && referencePrice > 0) {
            if (referencePrice < min) min = referencePrice;
            if (referencePrice > max) max = referencePrice;
        }

        const padding = (max - min) * 0.16 || (max > 0 ? max * 0.1 : 1);
        const paddedMin = Math.max(0, min - padding);
        const paddedMax = max + padding;

        return {
            minPrice: paddedMin,
            maxPrice: paddedMax,
            priceRange: paddedMax - paddedMin || 1,
        };
    }, [data, referencePrice]);

    const points = useMemo(() => {
        if (!data || data.length === 0) return [];
        const count = data.length;
        return data.map((d, i) => {
            const x = paddingLeft + (i / Math.max(1, count - 1)) * chartWidth;
            const normalized = (d.close - minPrice) / priceRange;
            const y = paddingTop + chartHeight - normalized * chartHeight;
            return { x, y, data: d, index: i };
        });
    }, [data, minPrice, priceRange, chartWidth, chartHeight, paddingLeft, paddingTop]);

    const linePath = useMemo(() => generateSmoothPath(points), [points]);
    const areaPath = useMemo(() => generateAreaPath(points, chartBottom), [points, chartBottom]);

    const latestPrice = referencePrice ?? (data.length > 0 ? data[data.length - 1].close : undefined);
    const refY = useMemo(() => {
        if (latestPrice === undefined) return null;
        const normalized = (latestPrice - minPrice) / priceRange;
        return paddingTop + chartHeight - normalized * chartHeight;
    }, [latestPrice, minPrice, priceRange, paddingTop, chartHeight]);

    const labelIndices = useMemo(() => {
        const count = data.length;
        if (count <= 4) return data.map((_, i) => i);
        if (width < 420) {
            return [0, Math.floor(count * 0.5), count - 1];
        }
        return [
            0,
            Math.floor(count * 0.25),
            Math.floor(count * 0.5),
            Math.floor(count * 0.75),
            count - 1,
        ];
    }, [data, width]);

    const activePoint = hoverIndex !== null && points[hoverIndex] ? points[hoverIndex] : null;

    return (
        <div className={`relative flex flex-col w-full ${className}`}>
            {showTimeframeSelector && (
                <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center rounded-xl border border-border/50 bg-muted/40 p-1">
                        {timeframes.map((tf) => (
                            <button
                                key={tf}
                                type="button"
                                onClick={() => onTimeframeChange?.(tf)}
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                    timeframe === tf
                                        ? "bg-primary text-primary-foreground font-semibold"
                                        : "text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                {tf}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div
                ref={containerRef}
                className={`relative w-full min-w-0 select-none ${fillHeight ? "min-h-0 flex-1" : ""}`}
            >
                <svg
                    viewBox={`0 0 ${width} ${height}`}
                    className={`block w-full overflow-visible ${
                        fillHeight ? "absolute inset-0 h-full" : "h-auto"
                    }`}
                    onMouseLeave={() => setHoverIndex(null)}
                    onMouseMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const clientX = e.clientX - rect.left;
                        const svgX = (clientX / rect.width) * width;
                        const relativeX = svgX - paddingLeft;
                        const ratio = Math.max(0, Math.min(1, relativeX / chartWidth));
                        const index = Math.round(ratio * (points.length - 1));
                        if (index >= 0 && index < points.length) {
                            setHoverIndex(index);
                        } else {
                            setHoverIndex(null);
                        }
                    }}
                >
                    <defs>
                        <linearGradient id={`worthAreaGrad-${id}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--primary, #79AFFF)" stopOpacity="0.22" />
                            <stop offset="50%" stopColor="var(--primary, #79AFFF)" stopOpacity="0.08" />
                            <stop offset="100%" stopColor="var(--primary, #79AFFF)" stopOpacity="0.00" />
                        </linearGradient>
                    </defs>

                    {/* Horizontal Grid lines */}
                    {[0.1, 0.5, 0.9].map((lvl, idx) => {
                        const y = paddingTop + lvl * chartHeight;
                        return (
                            <line
                                key={idx}
                                x1={paddingLeft}
                                y1={y}
                                x2={paddingLeft + chartWidth}
                                y2={y}
                                stroke="currentColor"
                                className="text-border/40"
                                strokeDasharray="3 3"
                                strokeWidth="1"
                            />
                        );
                    })}

                    {/* Area fill */}
                    {areaPath && (
                        <path
                            d={areaPath}
                            fill={`url(#worthAreaGrad-${id})`}
                        />
                    )}

                    {/* Smooth Line */}
                    {linePath && (
                        <path
                            d={linePath}
                            fill="none"
                            stroke="var(--primary, #79AFFF)"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    )}

                    {/* Reference Price Dashed Line and Badge */}
                    {refY !== null && refY >= paddingTop - 5 && refY <= chartBottom + 5 && (
                        <g>
                            <line
                                x1={paddingLeft}
                                y1={refY}
                                x2={paddingLeft + chartWidth + 6}
                                y2={refY}
                                stroke="var(--primary, #79AFFF)"
                                strokeWidth="1.25"
                                strokeDasharray="4 3"
                                strokeOpacity="0.75"
                            />
                            <rect
                                x={paddingLeft + chartWidth + 7}
                                y={refY - 10}
                                width={50}
                                height={20}
                                rx="5"
                                fill="var(--primary, #79AFFF)"
                            />
                            <text
                                x={paddingLeft + chartWidth + 32}
                                y={refY + 3.5}
                                fill="var(--primary-foreground, #050505)"
                                fontSize="10.5"
                                fontWeight="700"
                                textAnchor="middle"
                            >
                                ${latestPrice?.toFixed(2)}
                            </text>
                        </g>
                    )}

                    {/* Active Hover crosshair & point */}
                    {activePoint && (
                        <g pointerEvents="none">
                            <line
                                x1={activePoint.x}
                                y1={paddingTop}
                                x2={activePoint.x}
                                y2={chartBottom}
                                stroke="var(--primary, #79AFFF)"
                                strokeWidth="1"
                                strokeDasharray="3 3"
                                strokeOpacity="0.55"
                            />
                            <circle
                                cx={activePoint.x}
                                cy={activePoint.y}
                                r="6"
                                fill="var(--primary, #79AFFF)"
                                fillOpacity="0.25"
                            />
                            <circle
                                cx={activePoint.x}
                                cy={activePoint.y}
                                r="3.5"
                                fill="var(--primary, #79AFFF)"
                                stroke="var(--card, #0D0D0F)"
                                strokeWidth="1.5"
                            />
                        </g>
                    )}

                    {/* X-Axis Time Labels */}
                    {labelIndices.map((idx) => {
                        const pt = points[idx];
                        if (!pt) return null;
                        return (
                            <text
                                key={`label-${idx}`}
                                x={pt.x}
                                y={height - 6}
                                fill="currentColor"
                                className="text-muted-foreground"
                                fontSize="9.5"
                                fontWeight="500"
                                textAnchor={
                                    idx === 0
                                        ? "start"
                                        : idx === points.length - 1
                                          ? "end"
                                          : "middle"
                                }
                            >
                                {pt.data.timeLabel}
                            </text>
                        );
                    })}
                </svg>

                {/* Subtle Interactive Tooltip */}
                {activePoint && (
                    <div
                        className="pointer-events-none absolute z-20 flex flex-col gap-0.5 rounded-xl border border-border/60 bg-card/95 px-3 py-1.5 text-xs shadow-2xl backdrop-blur-md transition-all duration-75"
                        style={{
                            left: `${(activePoint.x / width) * 100}%`,
                            top: `${(activePoint.y / height) * 100}%`,
                            transform: `translate(${activePoint.x > width * 0.65 ? "-108%" : "12%"}, -50%)`,
                        }}
                    >
                        <span className="text-[11px] font-medium text-muted-foreground">
                            {activePoint.data.timeLabel}
                        </span>
                        <div className="flex items-center gap-1 font-semibold text-foreground">
                            <span className="text-sm text-primary">
                                ${activePoint.data.close.toFixed(2)}
                            </span>
                            <span className="text-[10px] font-normal text-muted-foreground">
                                /min
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
