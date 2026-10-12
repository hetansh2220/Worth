"use client";

import { MetricChart } from "@/components/metric-chart";
import type { ChartConfig } from "@/components/ui/chart";
import type { Portfolio, PortfolioHistory } from "@/api/portfolio";

const chartConfig = { amount: { label: "USDC value", color: "var(--primary)" } } satisfies ChartConfig;
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function formatPortfolioValue(value: number) {
  if (value > 0 && value < 0.01) return `$${value.toFixed(6)}`;
  return currency.format(value);
}

export function PortfolioChart({ portfolio, history, histories, loading }: { portfolio: Portfolio | null; history: PortfolioHistory | null; histories: Partial<Record<PortfolioHistory["range"], PortfolioHistory>>; loading: boolean }) {
  const usdcBalance = portfolio?.holdings.find((holding) => holding.symbol === "USDC")?.amount ?? 0;
  const fallback = [{ period: "Now", amount: usdcBalance }];
  const periods = [
    { value: "1d", label: "Daily", data: histories["1d"]?.points ?? (history?.range === "1d" ? history.points : fallback) },
    { value: "7d", label: "Weekly", data: histories["7d"]?.points ?? (history?.range === "7d" ? history.points : fallback) },
    { value: "30d", label: "Monthly", data: histories["30d"]?.points ?? (history?.range === "30d" ? history.points : fallback) },
  ];
  return (
    <MetricChart
      title="Portfolio"
      value={loading ? "—" : formatPortfolioValue(usdcBalance)}
      description={<p className="text-sm text-muted-foreground">{loading ? "Loading wallet data…" : "USDC balance"}</p>}
      config={chartConfig}
      periods={periods}
      tooltipValueFormatter={formatPortfolioValue}
      loading={loading}
    />
  );
}
