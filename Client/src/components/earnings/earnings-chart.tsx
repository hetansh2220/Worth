"use client";

import { MetricChart } from "@/components/metric-chart";
import type { ChartConfig } from "@/components/ui/chart";
import type { EarningsData } from "@/api/earnings";

const chartConfig = { amount: { label: "Earnings ($)", color: "var(--primary)" } } satisfies ChartConfig;
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function EarningsChart({ data }: { data: EarningsData }) {
  return (
    <MetricChart
      title="Total earnings"
      value={currency.format(data.totalEarnings)}
      description={<p className="text-sm tabular-nums">{currency.format(data.todayEarnings)} Today</p>}
      config={chartConfig}
      periods={data.periods}
    />
  );
}
