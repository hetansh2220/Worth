import { BankIcon, ArrowDownLeftIcon, ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Portfolio } from "@/api/portfolio";
import { Skeleton } from "@/components/ui/skeleton";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const quantity = new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 });

export function BalanceCards({ portfolio, loading }: { portfolio: Portfolio | null; loading: boolean }) {
  const usdc = portfolio?.holdings.find((holding) => holding.symbol === "USDC")?.amount ?? 0;
  const creatorValue = portfolio?.holdings.filter((holding) => holding.symbol !== "USDC").reduce((total, holding) => total + holding.value, 0) ?? 0;
  const balances = [
    { title: "Portfolio value", amount: portfolio ? currency.format(portfolio.totalValue) : "—", description: "USDC equivalent", icon: BankIcon },
    { title: "USDC balance", amount: portfolio ? quantity.format(usdc) : "—", description: "Available in wallet", icon: ArrowDownLeftIcon },
    { title: "Creator tokens", amount: portfolio ? currency.format(creatorValue) : "—", description: "Current market value", icon: ArrowUpRightIcon },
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
