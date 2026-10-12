"use client";

import { useState } from "react";
import { SortAscendingIcon, SortDescendingIcon } from "@phosphor-icons/react";
import type { Portfolio } from "@/api/portfolio";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const quantity = new Intl.NumberFormat("en-US", { maximumFractionDigits: 8 });

function formatTokenValue(value: number) {
  if (value > 0 && value < 0.01) return `$${value.toFixed(6)}`;
  return currency.format(value);
}

export function TransactionHistory({ portfolio, loading }: { portfolio: Portfolio | null; loading: boolean }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"asc" | "desc" | null>(null);
  const filtered = (portfolio?.holdings ?? []).filter((holding) => holding.username !== null).filter((holding) =>
    `${holding.mint} ${holding.name} ${holding.symbol}`.toLowerCase().includes(search.trim().toLowerCase())
  );
  if (sort) filtered.sort((a, b) => sort === "asc" ? a.amount - b.amount : b.amount - a.amount);

  return (
    <Card className="bg-transparent ring-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-4">
        <CardTitle className="text-xl">Holdings</CardTitle>
        <Input disabled={loading} aria-label="Search by token name, symbol, or mint" placeholder="Search token or mint" value={search} onChange={(event) => setSearch(event.target.value)} className="w-full sm:w-64" />
      </CardHeader>
      <CardContent>
        <Table aria-label="Holdings">
          <TableHeader className="[&_tr]:border-0">
            <TableRow className="border-0 hover:bg-transparent">
              <TableHead scope="col">Token</TableHead>
              <TableHead scope="col" className="text-right">Value</TableHead>
              <TableHead scope="col" className="text-right" aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : "none"}>
                <Button variant="ghost" size="sm" onClick={() => setSort(sort === "desc" ? "asc" : "desc")}>
                  Amount {sort === "asc" ? <SortAscendingIcon aria-hidden="true" /> : <SortDescendingIcon aria-hidden="true" />}
                </Button>
              </TableHead>
              <TableHead scope="col" className="text-right">Mint</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && Array.from({ length: 3 }, (_, index) => (
              <TableRow key={`holdings-skeleton-${index}`} className="border-0">
                <TableCell><div className="flex items-center gap-3"><Skeleton className="size-10 rounded-full" /><div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-3 w-14" /></div></div></TableCell>
                <TableCell><Skeleton className="ml-auto h-4 w-20" /></TableCell>
                <TableCell><Skeleton className="ml-auto h-4 w-24" /></TableCell>
                <TableCell><Skeleton className="ml-auto h-4 w-28" /></TableCell>
              </TableRow>
            ))}
            {!loading && filtered.map((holding) => (
              <TableRow key={holding.mint} className="border-0 hover:bg-transparent">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={holding.image || undefined} alt={`${holding.name} logo`} />
                      <AvatarFallback>{holding.symbol}</AvatarFallback>
                    </Avatar>
                    <div><p className="font-medium">{holding.name}</p><p className="text-xs text-muted-foreground">{holding.symbol}</p></div>
                  </div>
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatTokenValue(holding.value)}</TableCell>
                <TableCell className="text-right">
                  <p className="font-medium tabular-nums">{quantity.format(holding.amount)}</p>
                </TableCell>
                <TableCell className="max-w-32 truncate text-right font-mono text-xs text-muted-foreground" title={holding.mint}>{holding.mint}</TableCell>
              </TableRow>
            ))}
            {!loading && filtered.length === 0 ? <TableRow className="border-0 hover:bg-transparent"><TableCell colSpan={4} className="h-24 text-center text-muted-foreground">No creator tokens held.</TableCell></TableRow> : null}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
