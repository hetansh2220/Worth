import type { ReactNode } from "react";
import { CurrencyDollarIcon, UserIcon, ClockIcon, EyeIcon, ShareIcon, StarIcon } from "@phosphor-icons/react/dist/ssr";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { ReferralLink } from "@/components/earnings/referral-link";
import type { EarningsData } from "@/api/earnings";
import { Skeleton } from "@/components/ui/skeleton";

function AnalyticsCard({ icon, value, label, detail, action }: {
  icon?: ReactNode;
  value: ReactNode;
  label: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <Card>
      {icon ? <CardHeader><span className="text-muted-foreground" aria-hidden="true">{icon}</span></CardHeader> : null}
      <CardContent className="space-y-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <p className="flex items-center gap-1 font-heading text-[32px] leading-tight font-medium tracking-[-1px] tabular-nums">{value}</p>
          {detail ? <span className="text-sm text-muted-foreground tabular-nums">{detail}</span> : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardDescription>{label}</CardDescription>
          {action}
        </div>
      </CardContent>
    </Card>
  );
}

function LoadingAnalyticsCard() {
  return <Card><CardHeader><Skeleton className="size-6" /></CardHeader><CardContent className="space-y-2"><Skeleton className="h-9 w-24" /><Skeleton className="h-4 w-32" /></CardContent></Card>;
}

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function EarningsAnalytics({ data, loading }: { data: EarningsData | null; loading: boolean }) {
  if (loading || !data) {
    return (
      <section aria-labelledby="analytics-heading" className="space-y-6">
        <h2 id="analytics-heading" className="font-heading text-[32px] font-medium tracking-[-1px]">Analytics</h2>
        {['time-market', 'profile', 'activity'].map((section) => <section key={section} className="space-y-3"><Skeleton className="h-5 w-32" /><div className="grid gap-4 sm:grid-cols-3"><LoadingAnalyticsCard /><LoadingAnalyticsCard /><LoadingAnalyticsCard /></div></section>)}
      </section>
    );
  }
  const activity = [
    { label: "Total trading volume (24h)", value: currency.format(data.totalTradingVolume) },
    { label: "Total minute volume (24h)", value: `${data.totalMinuteVolume} min` },
    { label: "Completed DMs", value: String(data.dmCount) },
  ];
  return (
    <section aria-labelledby="analytics-heading" className="space-y-6">
      <h2 id="analytics-heading" className="font-heading text-[32px] font-medium tracking-[-1px]">Analytics</h2>
      <section aria-labelledby="time-market-heading" className="space-y-3">
        <h3 id="time-market-heading" className="text-base font-medium">Your time market</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <AnalyticsCard icon={<CurrencyDollarIcon size={24} />} value={currency.format(data.tokenPrice)} label="Creator token price" />
          <AnalyticsCard icon={<UserIcon size={24} />} value={String(data.holderCount)} label="Top holders found" />
          <AnalyticsCard icon={<ClockIcon size={24} />} value={currency.format(data.marketCap)} label="Market cap" />
        </div>
      </section>
      <section aria-labelledby="profile-analytics-heading" className="space-y-3">
        <h3 id="profile-analytics-heading" className="text-base font-medium">Your profile</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <AnalyticsCard icon={<EyeIcon size={24} />} value={String(data.profileViews)} label="Profile views" />
          <AnalyticsCard icon={<ShareIcon size={24} />} value={String(data.referrals)} label="Referrals" action={<ReferralLink />} />
          <AnalyticsCard icon={<StarIcon size={24} />} value={<><StarIcon size={20} weight="fill" aria-hidden="true" />{data.averageRating ? data.averageRating.toFixed(1) : "—"}</>} label={`Rating · ${data.reviewCount} reviews`} />
        </div>
      </section>
      <section aria-labelledby="activity-heading" className="space-y-3">
        <h3 id="activity-heading" className="text-base font-medium">Activity</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          {activity.map((metric) => <AnalyticsCard key={metric.label} value={metric.value} label={metric.label} />)}
        </div>
      </section>
    </section>
  );
}
