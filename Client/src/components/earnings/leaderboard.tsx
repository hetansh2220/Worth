import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

export type LeaderboardEntry = {
  name: string;
  initials: string;
  wallet: string;
  amount: number;
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function Leaderboard({ title, amountLabel, entries, loading = false }: {
  title: string;
  amountLabel: string;
  entries: LeaderboardEntry[];
  loading?: boolean;
}) {
  const rankedEntries = [...entries].sort((a, b) => b.amount - a.amount);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <Table aria-label={title}>
          <TableBody>
            {loading && Array.from({ length: 2 }, (_, index) => (
              <TableRow key={`leaderboard-skeleton-${index}`} className="border-0">
                <TableCell><div className="flex items-center gap-3"><Skeleton className="size-10 rounded-full" /><Skeleton className="h-4 w-24" /></div></TableCell>
                <TableCell><Skeleton className="ml-auto h-4 w-20" /></TableCell>
              </TableRow>
            ))}
            {!loading && rankedEntries.map((entry) => (
              <TableRow key={entry.wallet} className="border-0">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar><AvatarFallback>{entry.initials}</AvatarFallback></Avatar>
                    <p className="font-medium">{entry.name}</p>
                  </div>
                </TableCell>
                <TableCell className="text-right tabular-nums"><span className="sr-only">{amountLabel}: </span>{currency.format(entry.amount)}</TableCell>
              </TableRow>
            ))}
            {!loading && rankedEntries.length === 0 && <TableRow className="border-0"><TableCell colSpan={2} className="py-8 text-center text-sm text-muted-foreground">No data available.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
