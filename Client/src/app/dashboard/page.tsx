"use client";

import { BalanceCards } from "@/components/home/balance-cards";
import { PortfolioChart } from "@/components/home/portfolio-chart";
import { CryptoWatchlist } from "@/components/home/crypto-watchlist";
import { TotalBalance } from "@/components/home/total-balance";
import { TransactionHistory } from "@/components/home/transaction-history";
import Link from "next/link";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/users";

export default function Home() {
  const { user } = useCurrentUser();
  return (
    <main className="grid gap-4 p-4 lg:grid-cols-3">
      <h1 className="sr-only">Home dashboard</h1>
      {!user?.token && <div className="flex justify-end lg:col-span-3"><Button nativeButton={false} render={<Link href="/create-market" />} className="gap-2">Create your market <ArrowUpRightIcon /></Button></div>}
      <div className="min-w-0 space-y-4 lg:col-span-2">
        <PortfolioChart />
        <div className="pt-4">
          <BalanceCards />
        </div>
        <TransactionHistory />
      </div>
      <div className="min-w-0 space-y-4">
        <TotalBalance depositAddress="7sQArAHvjCjVNJ97VoBZREY1pE2VvWJ1CsGiKsBSQHTh" />
        <CryptoWatchlist />
      </div>
    </main>
  );
}
