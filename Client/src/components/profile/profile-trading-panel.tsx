"use client";

import { useId, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useSignTransaction } from "@privy-io/react-auth/solana";
import { useSolanaWallets } from "@privy-io/react-auth/solana";
import { Connection, Transaction } from "@solana/web3.js";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { prepareSwap, submitSwap } from "@/api/trading";
import { usersApi } from "@/api/users";

export function ProfileTradingPanel({
  username,
  minutePrice = 0.12,
}: {
  username: string;
  minutePrice?: number;
}) {
  const [side, setSide] = useState("buy");
  const [unit, setUnit] = useState("minutes");
  const [amount, setAmount] = useState("1");
  const [walletNotice, setWalletNotice] = useState("");
  const { getAccessToken } = usePrivy();
  const { wallets, ready: walletsReady } = useSolanaWallets();
  const { signTransaction } = useSignTransaction();
  const inputId = useId();
  const numericAmount = Number(amount);
  const valid =
    amount.trim() !== "" && Number.isFinite(numericAmount) && numericAmount > 0;
  const usd = unit === "usd" ? numericAmount : numericAmount * minutePrice;
  const minutes =
    unit === "minutes" ? numericAmount : numericAmount / minutePrice;

  function changeUnit(next: string) {
    if (valid && minutePrice > 0) {
      setAmount(
        (next === "usd" ? usd : minutes).toFixed(next === "usd" ? 2 : 4),
      );
    }
    setUnit(next);
  }

  return (
    <Card className="h-fit gap-5">
      <CardContent className="space-y-6">
        <Tabs value={side} onValueChange={(value) => setSide(String(value))}>
          <TabsList
            className="w-full p-[3px] group-data-horizontal/tabs:h-[52px]"
            aria-label="Trade direction"
          >
            <TabsTrigger value="buy" className="px-6 py-3 text-base">
              Buy
            </TabsTrigger>
            <TabsTrigger value="sell" className="px-6 py-3 text-base">
              Sell
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="space-y-3">
          <label htmlFor={inputId} className="sr-only">
            Amount in {unit === "usd" ? "USD" : "minutes"}
          </label>
          <div className="flex flex-col items-center gap-3">
            <Input
              id={inputId}
              className="h-24 w-full border-0 bg-transparent text-center text-5xl font-medium shadow-none focus-visible:ring-0 md:text-5xl dark:bg-transparent [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="1.0"
              aria-invalid={amount !== "" && !valid}
            />
            <Tabs
              value={unit}
              onValueChange={(value) => changeUnit(String(value))}
            >
              <TabsList aria-label="Amount unit">
                <TabsTrigger value="minutes" className="px-3">
                  Minutes
                </TabsTrigger>
                <TabsTrigger value="usd" className="px-3">
                  USD
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[15, 30, 60].map((preset) => (
              <Button
                key={preset}
                variant="outline"
                onClick={() => setAmount(String(preset))}
              >
                {unit === "usd" ? `$${preset}` : `${preset} min`}
              </Button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <Button
            className="h-11 w-full text-base"
            onClick={async () => {
              try {
                const token = await getAccessToken();
                if (!token)
                  throw new Error("Please connect your wallet first.");
                console.log("Trade auth ready", { hasAccessToken: true, username, side });
                // A buy is paid in USDC. When the panel is in minutes mode,
                // convert the requested minutes to its USD/USDC price first.
                const inputAmount = side === "buy" ? usd : numericAmount;
                const inputBaseUnits = Math.round(inputAmount * 1_000_000).toString();
                const prepared = await prepareSwap(token, {
                  creatorUsername: username,
                  side: side as "buy" | "sell",
                  amountIn: inputBaseUnits,
                  minimumAmountOut: "1",
                });
                console.log("Prepared swap:", prepared);
                const transaction = Transaction.from(
                  Buffer.from(prepared.transaction, "base64"),
                );
                const profile = await usersApi.getMe(token);
                const solanaWallet = wallets.find((wallet) => wallet.address === profile.walletAddress);
                if (!walletsReady || !solanaWallet) {
                  throw new Error("Your saved Privy Solana wallet is not available. Please reconnect the wallet.");
                }
                console.log("Trade wallet check", {
                  privyWallet: solanaWallet.address,
                  transactionFeePayer: transaction.feePayer?.toBase58(),
                  recentBlockhash: transaction.recentBlockhash,
                  instructionCount: transaction.instructions.length,
                  walletReady: walletsReady,
                });
                if (transaction.feePayer?.toBase58() !== solanaWallet.address) {
                  throw new Error("Transaction payer does not match the active Privy wallet.");
                }
                const signed = await signTransaction({
                  transaction,
                  connection: new Connection(
                    process.env.NEXT_PUBLIC_SOLANA_RPC_URL ??
                      "https://api.devnet.solana.com",
                    "confirmed",
                  ),
                  address: solanaWallet.address,
                });
                console.log("Trade signed", { signer: solanaWallet.address });
                const submitted = await submitSwap(
                  token,
                  Buffer.from(signed.serialize()).toString("base64"),
                );
                console.log("Trade submitted", submitted);
                window.dispatchEvent(new Event("worth:portfolio-updated"));
                setWalletNotice(
                  `Trade confirmed: ${submitted.signature.slice(0, 8)}…`,
                );
              } catch (cause) {
                setWalletNotice(
                  cause instanceof Error
                    ? cause.message
                    : "Could not prepare trade.",
                );
              }
            }}
          >
            Confirm
          </Button>
          {walletNotice && (
            <p role="status" className="text-sm text-muted-foreground">
              {walletNotice}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
