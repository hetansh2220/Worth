import { DepositDialog } from "@/components/dialogs/deposit-dialog";
import { WithdrawDialog } from "@/components/dialogs/withdraw-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Portfolio } from "@/api/portfolio";
import { Skeleton } from "@/components/ui/skeleton";
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

export function TotalBalance({ depositAddress, portfolio, loading }: { depositAddress?: string; portfolio: Portfolio | null; loading: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Total Balance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {loading ? <Skeleton className="h-10 w-36" /> : <p className="text-3xl font-semibold tabular-nums">{currency.format(portfolio?.totalValue ?? 0)}</p>}
        {loading ? <Skeleton className="h-4 w-44" /> : <p className="text-xs text-muted-foreground">USDC equivalent · SOL: {portfolio?.solBalance.toFixed(4) ?? "0.0000"}</p>}
        <div className="grid grid-cols-2 gap-2">
          <DepositDialog address={depositAddress} />
          <WithdrawDialog />
        </div>
      </CardContent>
    </Card>
  );
}
