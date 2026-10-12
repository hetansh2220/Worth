import type { Portfolio } from "@/api/portfolio";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";



const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function formatTokenValue(value: number) {
  if (value > 0 && value < 0.01) return `$${value.toFixed(6)}`;
  return priceFormatter.format(value);
}
export function CryptoWatchlist({ portfolio, loading }: { portfolio: Portfolio | null; loading: boolean }) {
  const creatorHoldings = portfolio?.holdings.filter((holding) => holding.username !== null) ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Watchlist</CardTitle>
      </CardHeader>
      <CardContent>
        <Table aria-label="Watchlist" className="border-separate border-spacing-0">
          <TableBody>
            {loading && Array.from({ length: 3 }, (_, index) => (
              <TableRow key={`watchlist-skeleton-${index}`} className="border-0">
                <TableCell><div className="flex items-center gap-3"><Skeleton className="size-10 rounded-full" /><div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-3 w-14" /></div></div></TableCell>
                <TableCell className="text-right"><div className="ml-auto space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="ml-auto h-3 w-24" /></div></TableCell>
              </TableRow>
            ))}
            {!loading && creatorHoldings.slice(0, 5).map((token) => (
              <TableRow key={token.mint} className="border-0 hover:bg-transparent hover:[&>td]:bg-muted/50">
                <TableCell className="rounded-l-md">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={token.image || undefined} alt={`${token.name} logo`} />
                      <AvatarFallback>{token.symbol}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{token.name}</p>
                      <p className="text-xs text-muted-foreground">{token.symbol}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="rounded-r-md text-right">
                  <p className="font-medium tabular-nums">{formatTokenValue(token.value)}</p>
                  <p className="text-xs tabular-nums text-muted-foreground">{token.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })} {token.symbol}</p>
                </TableCell>
              </TableRow>
            ))}
            {!loading && creatorHoldings.length === 0 && <TableRow><TableCell className="py-8 text-center text-sm text-muted-foreground">No creator tokens held.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
