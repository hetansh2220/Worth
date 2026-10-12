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
import { usePortfolio } from "@/hooks/portfolio";

export default function Home() {
  const { user } = useCurrentUser();
  const { portfolio, history, histories, loading: portfolioLoading } = usePortfolio();
  return (
    <main className="grid gap-4 p-4 lg:grid-cols-3">
      <h1 className="sr-only">Home dashboard</h1>
      {!user?.token && <div className="flex justify-end lg:col-span-3"><Button nativeButton={false} render={<Link href="/create-market" />} className="gap-2">Create your market <ArrowUpRightIcon /></Button></div>}
      <div className="min-w-0 space-y-4 lg:col-span-2">
        <PortfolioChart portfolio={portfolio} history={history} histories={histories} loading={portfolioLoading} />
        <div className="pt-4">
          <BalanceCards portfolio={portfolio} loading={portfolioLoading} />
        </div>
        <TransactionHistory portfolio={portfolio} loading={portfolioLoading} />
      </div>
      <div className="min-w-0 space-y-4">
        <TotalBalance depositAddress={user?.walletAddress} portfolio={portfolio} loading={portfolioLoading} />
        <CryptoWatchlist portfolio={portfolio} loading={portfolioLoading} />
      </div>
    </main>
  );
}
