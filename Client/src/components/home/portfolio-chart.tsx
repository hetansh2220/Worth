"use client";

import { MetricChart } from "@/components/metric-chart";
import type { ChartConfig } from "@/components/ui/chart";
import type { Portfolio } from "@/api/portfolio";

const chartConfig = { amount: { label: "Value", color: "var(--primary)" } } satisfies ChartConfig;
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function PortfolioChart({ portfolio, loading }: { portfolio: Portfolio | null; loading: boolean }) {
  const periods = [{
    value: "holdings",
    label: "Holdings",
    data: (portfolio?.holdings ?? []).map((holding) => ({ period: holding.symbol, amount: holding.value })),
  }];
  return (
    <MetricChart
      title="Portfolio"
      value={loading ? "—" : currency.format(portfolio?.totalValue ?? 0)}
      description={<p className="text-sm text-muted-foreground">{loading ? "Loading wallet data…" : "Current USDC-equivalent value"}</p>}
      config={chartConfig}
      periods={periods}
      loading={loading}
    />
  );
}
