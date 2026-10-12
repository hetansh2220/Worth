import { DepositDialog } from "@/components/dialogs/deposit-dialog";
import { WithdrawDialog } from "@/components/dialogs/withdraw-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Portfolio } from "@/api/portfolio";
import { Skeleton } from "@/components/ui/skeleton";
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

function formatPortfolioValue(value: number) {
  if (value > 0 && value < 0.01) return `$${value.toFixed(6)}`;
  return currency.format(value);
}

export function TotalBalance({ depositAddress, portfolio, loading }: { depositAddress?: string; portfolio: Portfolio | null; loading: boolean }) {
  const usdcBalance = portfolio?.holdings.find((holding) => holding.symbol === "USDC")?.amount ?? 0;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Total Balance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {loading ? <Skeleton className="h-10 w-36" /> : <p className="text-3xl font-semibold tabular-nums">{formatPortfolioValue(usdcBalance)}</p>}
        <div className="grid grid-cols-2 gap-2">
          <DepositDialog address={depositAddress} />
          <WithdrawDialog />
        </div>
      </CardContent>
    </Card>
  );
}
