"use client";

import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type PricePoint = { time: number; price: number };
type ChartRange = "1d" | "7d" | "30d";

const chartRanges: Array<{ value: ChartRange; label: string }> = [
  { value: "1d", label: "1D" },
  { value: "7d", label: "1W" },
  { value: "30d", label: "1M" },
];

export function ProfileTradingChart({ username }: { username: string }) {
  const [points, setPoints] = useState<PricePoint[]>([]);
  const [token, setToken] = useState("");
  const [price, setPrice] = useState<number | null>(null);
  const [range, setRange] = useState<ChartRange>("1d");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
    async function loadChart() {
      try {
        const response = await fetch(`${apiUrl}/creator-tokens/chart/${encodeURIComponent(username)}?range=${range}`, { cache: "no-store" });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message ?? "Chart unavailable");
        if (cancelled) return;
        const nextPoint = { time: result.timestamp, price: Number(result.price) };
        setToken(result.token);
        setPrice(nextPoint.price);
        const historicalPoints = Array.isArray(result.points) ? result.points : [];
        setPoints([...historicalPoints, nextPoint].filter((point, index, all) => index === all.findIndex((candidate) => candidate.time === point.time)));
        setFailed(false);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setLoading(false);
        }
      }
    }
    setLoading(true);
    void loadChart();
    const interval = window.setInterval(loadChart, 15000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [range, username]);

  const chartData = useMemo(() => points.map((point) => ({
    ...point,
    label: range === "1d"
      ? new Date(point.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : new Date(point.time).toLocaleDateString([], { month: "short", day: "numeric" }),
  })), [points, range]);

  return (
    <section aria-label="Creator token price chart" className="overflow-hidden rounded-xl border border-white/5 bg-card/40 p-4">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Creator token history</p>
          <p className="mt-1 text-sm text-muted-foreground">{token ? `${token.slice(0, 6)}…${token.slice(-4)}` : "Loading pool"}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center rounded-lg border border-white/10 bg-black/20 p-1" aria-label="Chart time range">
            {chartRanges.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setRange(item.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${range === item.value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-white/10 hover:text-foreground"}`}
                aria-pressed={range === item.value}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="text-2xl font-semibold tabular-nums">{price === null ? "—" : `$${price.toFixed(6)}`}</p>
        </div>
      </div>
      <div className="h-[320px] w-full sm:h-[430px]">
        {chartData.length > 1 ? <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
          <AreaChart data={chartData}>
            <defs><linearGradient id="creator-token-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
            <XAxis dataKey="label" tick={{ fill: "#8b8b8b", fontSize: 12 }} axisLine={false} tickLine={false} minTickGap={28} />
            <YAxis hide domain={["auto", "auto"]} />
            <Tooltip formatter={(value) => [`$${Number(value).toFixed(6)}`, "Price"]} labelFormatter={(label) => String(label)} contentStyle={{ background: "#171717", border: "1px solid rgba(255,255,255,.1)", borderRadius: 12 }} />
            <Area type="monotone" dataKey="price" stroke="var(--primary)" strokeWidth={2} fill="url(#creator-token-fill)" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer> : <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">{loading ? "Loading historical pool data…" : "No trades found for this period yet."}<span className="text-xs">Try another range after the token has traded.</span></div>}
      </div>
      {failed && <p role="status" className="mt-2 text-sm text-muted-foreground">The creator token history is temporarily unavailable.</p>}
    </section>
  );
}
