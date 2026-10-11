import { DepositDialog } from "@/components/dialogs/deposit-dialog";
import { WithdrawDialog } from "@/components/dialogs/withdraw-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Portfolio } from "@/api/portfolio";
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

export function TotalBalance({ depositAddress, portfolio }: { depositAddress?: string; portfolio: Portfolio | null }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Total Balance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="text-3xl font-semibold tabular-nums">{portfolio ? currency.format(portfolio.totalValue) : "—"}</p>
        <p className="text-xs text-muted-foreground">USDC equivalent · SOL: {portfolio?.solBalance.toFixed(4) ?? "—"}</p>
        <div className="grid grid-cols-2 gap-2">
          <DepositDialog address={depositAddress} />
          <WithdrawDialog />
        </div>
      </CardContent>
    </Card>
  );
}
