"use client";

import { useState, type ReactNode } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useSolanaWallets } from "@privy-io/react-auth/solana";
import { useRouter } from "next/navigation";
import { Connection, PublicKey } from "@solana/web3.js";
import { ClockClockwiseIcon, XIcon } from "@phosphor-icons/react";
import { joinPrivateGroup } from "@/api/chats";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function GroupChatDialog({ username, creatorId, tokenMint, tokenSymbol, minutesOwned = 0, children }: {
  username: string;
  creatorId: string;
  tokenMint?: string;
  tokenSymbol: string;
  minutesOwned?: number;
  children: ReactNode;
}) {
  const [notice, setNotice] = useState("");
  const [joining, setJoining] = useState(false);
  const [balance, setBalance] = useState(minutesOwned);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const { getAccessToken } = usePrivy();
  const { wallets } = useSolanaWallets();
  const router = useRouter();

  async function loadBalance() {
    if (!tokenMint || wallets.length === 0) return;
    setBalanceLoading(true);
    try {
      const connection = new Connection(process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com", "confirmed");
      const mint = new PublicKey(tokenMint);
      const balances = await Promise.all(wallets.map(async (wallet) => {
        const accounts = await connection.getParsedTokenAccountsByOwner(new PublicKey(wallet.address), { mint });
        return accounts.value.reduce((total, account) => total + Number(account.account.data.parsed.info.tokenAmount.uiAmountString ?? "0"), 0);
      }));
      setBalance(balances.reduce((total, amount) => total + amount, 0));
    } catch {
      setBalance(minutesOwned);
    } finally {
      setBalanceLoading(false);
    }
  }

  return (
    <Dialog onOpenChange={(open) => { setNotice(""); if (open) void loadBalance(); }}> 
      <div className="relative rounded-xl">
        {children}
        <DialogTrigger className="absolute inset-0 cursor-pointer rounded-xl outline-none hover:bg-foreground/[0.02] focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Join ${username}'s group chat`} />
      </div>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl p-6 text-sm sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between gap-4">
            <DialogTitle className="min-w-0 break-words text-xl">Join {username}&apos;s group chat</DialogTitle>
            <DialogClose render={<Button variant="ghost" size="icon" className="size-9 rounded-lg border border-border text-muted-foreground hover:text-foreground" />} aria-label="Close">
              <XIcon className="size-5" aria-hidden="true" />
            </DialogClose>
          </div>
          <DialogDescription className="sr-only">Buy and hold {username}&apos;s creator token to join this private group.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <dl className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-muted-foreground">Access</dt>
              <dd className="tabular-nums">Hold {username}&apos;s creator token</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-muted-foreground">Your balance</dt>
              <dd className="tabular-nums">{balanceLoading ? "Loading…" : balance > 0 ? `${balance.toFixed(4)} ${tokenSymbol}` : "Buy tokens first"}</dd>
            </div>
          </dl>
          <div className="flex items-start gap-3 rounded-lg border border-border p-4">
            <span className="rounded-md bg-muted p-2 text-primary"><ClockClockwiseIcon size={20} aria-hidden="true" /></span>
            <div className="space-y-1">
              <h3 className="font-medium">Token-gated private group</h3>
              <p className="leading-relaxed text-muted-foreground">You can join while you hold {username}&apos;s creator token. Selling your tokens automatically removes your access.</p>
            </div>
          </div>
          {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
          <Button className="h-11 w-full text-base" disabled={joining} onClick={async () => {
            setJoining(true);
            setNotice("");
            try {
              const token = await getAccessToken();
              if (!token) throw new Error("Please connect your wallet first.");
              const result = await joinPrivateGroup(token, { creatorId });
              window.dispatchEvent(new Event("worth:chat-updated"));
              router.push(`/chats?chatId=${result.chat.id}`);
            } catch (cause) {
              setNotice(cause instanceof Error ? cause.message : "Could not join the private group.");
            } finally {
              setJoining(false);
            }
          }}>{joining ? "Checking token ownership…" : "Join private group"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
