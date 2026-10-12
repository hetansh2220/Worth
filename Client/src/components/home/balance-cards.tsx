import { BankIcon, ShareIcon, ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Portfolio } from "@/api/portfolio";
import { Skeleton } from "@/components/ui/skeleton";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

function formatPortfolioValue(value: number) {
  if (value > 0 && value < 0.01) return `$${value.toFixed(6)}`;
  return currency.format(value);
}

export function BalanceCards({ portfolio, loading }: { portfolio: Portfolio | null; loading: boolean }) {
  const usdc = portfolio?.holdings.find((holding) => holding.symbol === "USDC")?.amount ?? 0;
  const creatorValue = portfolio?.holdings.filter((holding) => holding.symbol !== "USDC").reduce((total, holding) => total + holding.value, 0) ?? 0;
  const balances = [
    { title: "Portfolio value", amount: portfolio ? formatPortfolioValue(usdc) : "—", description: "USDC balance", icon: BankIcon },
    { title: "Referral earnings", amount: portfolio ? currency.format(0) : "—", description: "From referrals", icon: ShareIcon },
    { title: "Creator tokens", amount: portfolio ? formatPortfolioValue(creatorValue) : "—", description: "Current market value", icon: ArrowUpRightIcon },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {balances.map(({ title, amount, description, icon: Icon }) => (
        <Card key={title}>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardAction><Icon size={20} aria-hidden="true" /></CardAction>
          </CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-8 w-28" /> : <p className="text-2xl font-semibold tabular-nums">{amount}</p>}
            {loading ? <Skeleton className="mt-1 h-4 w-24" /> : <CardDescription>{description}</CardDescription>}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
