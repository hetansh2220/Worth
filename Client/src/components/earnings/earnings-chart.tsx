"use client";

import { MetricChart } from "@/components/metric-chart";
import type { ChartConfig } from "@/components/ui/chart";
import type { EarningsData } from "@/api/earnings";

const chartConfig = { amount: { label: "Earnings ($)", color: "var(--primary)" } } satisfies ChartConfig;
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function EarningsChart({ data, loading }: { data: EarningsData | null; loading: boolean }) {
  const periods = data?.periods ?? [{ value: "earnings", label: "Daily", data: [] }];
  return (
    <MetricChart
      title="Total earnings"
      value={currency.format(data?.totalEarnings ?? 0)}
      description={<p className="text-sm tabular-nums">{currency.format(data?.todayEarnings ?? 0)} Today</p>}
      config={chartConfig}
      periods={periods}
      loading={loading}
    />
  );
}
