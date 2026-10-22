"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { useSignTransaction } from "@privy-io/react-auth/solana";
import { useSolanaWallets } from "@privy-io/react-auth/solana";
import { Connection, PublicKey } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { DynamicBondingCurveClient, SwapMode, getCurrentPoint, swapQuoteExactOut } from "@meteora-ag/dynamic-bonding-curve-sdk";
import BN from "bn.js";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const USDC_DEVNET = new PublicKey("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");

export function ProfileTradingPanel({
  username,
  minutePrice = 0.12,
  token,
}: {
  username: string;
  minutePrice?: number;
  token?: string;
}) {
  const [side, setSide] = useState("buy");
  const [unit, setUnit] = useState("minutes");
  const [amount, setAmount] = useState("1");
  const [walletNotice, setWalletNotice] = useState("");
  const [usdcBalance, setUsdcBalance] = useState<number | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const { wallets, ready: walletsReady } = useSolanaWallets();
  const { signTransaction } = useSignTransaction();
  const inputId = useId();
  const numericAmount = Number(amount);
  const valid =
    amount.trim() !== "" && Number.isFinite(numericAmount) && numericAmount > 0;
  const usd = unit === "usd" ? numericAmount : numericAmount * minutePrice;
  const minutes =
    unit === "minutes" ? numericAmount : numericAmount / minutePrice;
  const requiredUsdc = side === "buy" && valid ? usd : 0;
  const insufficientUsdc = usdcBalance !== null && requiredUsdc > usdcBalance;

  const refreshUsdcBalance = useCallback(async () => {
    const solanaWallet = wallets.find((wallet) => wallet.address);
    if (!walletsReady || !solanaWallet) {
      setUsdcBalance(null);
      return;
    }

    setBalanceLoading(true);
    try {
      const connection = new Connection(
        process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com",
        "confirmed",
      );
      const ata = getAssociatedTokenAddressSync(
        USDC_DEVNET,
        new PublicKey(solanaWallet.address),
        false,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID,
      );
      const balance = await connection.getTokenAccountBalance(ata, "confirmed").catch(() => null);
      setUsdcBalance(Number(balance?.value.uiAmountString ?? 0));
    } finally {
      setBalanceLoading(false);
    }
  }, [wallets, walletsReady]);

  useEffect(() => {
    void refreshUsdcBalance();
  }, [refreshUsdcBalance]);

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
        {side === "buy" && (
          <div className="rounded-xl border border-white/10 bg-background/60 px-4 py-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Available USDC</span>
              <span className="font-medium">
                {balanceLoading ? "Checking…" : usdcBalance === null ? "—" : `$${usdcBalance.toFixed(2)}`}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Required for this purchase</span>
              <span className="font-medium">{valid ? `$${requiredUsdc.toFixed(2)}` : "—"}</span>
            </div>
            {unit === "usd" && (
              <div className="mt-2 flex items-center justify-between gap-4 border-t border-white/10 pt-2">
                <span className="text-muted-foreground">Time you receive</span>
                <span className="font-medium text-primary">{valid && minutePrice > 0 ? `${minutes.toFixed(2)} minutes` : "—"}</span>
              </div>
            )}
            {insufficientUsdc && (
              <p className="mt-2 text-destructive">
                Insufficient USDC. Add ${(requiredUsdc - usdcBalance).toFixed(2)} more to continue.
              </p>
            )}
          </div>
        )}
        <div className="space-y-2">
          <Button
            className="h-11 w-full text-base"
            disabled={!valid || balanceLoading || insufficientUsdc}
            onClick={async () => {
              try {
                if (!token) throw new Error("This creator token is not available yet.");
                console.log("Client-side trade ready", { username, side });
                // A buy is paid in USDC. When the panel is in minutes mode,
                // convert the requested minutes to its USD/USDC price first.
                const inputAmount = side === "buy" ? usd : numericAmount;
                const inputBaseUnits = Math.round(inputAmount * 1_000_000).toString();
                const solanaWallet = wallets.find((wallet) => wallet.address);
                if (!walletsReady || !solanaWallet) {
                  throw new Error("Your saved Privy Solana wallet is not available. Please reconnect the wallet.");
                }
                const connection = new Connection(
                  process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com",
                  "confirmed",
                );
                const owner = new PublicKey(solanaWallet.address);
                const meteora = new DynamicBondingCurveClient(connection, "confirmed");
                const discoveredPool = await meteora.state.getPoolByBaseMint(new PublicKey(token));
                if (!discoveredPool) throw new Error("Creator pool was not found on-chain. Relaunch the creator token pool.");
                const pool = discoveredPool.account;
                if (pool.poolState.quoteReserve.toString() === "0") {
                  throw new Error("This creator pool has no USDC liquidity.");
                }
                let exactTokenAmount: BN | null = null;
                if (side === "buy" && unit === "minutes") {
                  const tokenSupply = await connection.getTokenSupply(new PublicKey(token), "confirmed");
                  const tokenScale = 10 ** tokenSupply.value.decimals;
                  exactTokenAmount = new BN(Math.round(numericAmount * tokenScale));
                }
                let maximumAmountIn = new BN(inputBaseUnits);
                if (exactTokenAmount) {
                  const poolConfig = await meteora.state.getPoolConfig(pool.poolState.config);
                  if (!poolConfig) throw new Error("Creator pool configuration was not found.");
                  const currentPoint = await getCurrentPoint(connection, poolConfig.activationType);
                  const quote = swapQuoteExactOut(
                    pool,
                    poolConfig,
                    false,
                    exactTokenAmount,
                    500,
                    false,
                    currentPoint,
                    false,
                  );
                  if (!quote.maximumAmountIn) throw new Error("Could not calculate the USDC quote for this purchase.");
                  maximumAmountIn = quote.maximumAmountIn;
                  console.info("Exact creator-token quote", {
                    requestedTokens: numericAmount,
                    maximumUsdcBaseUnits: maximumAmountIn.toString(),
                  });
                }
                const inputMint = side === "sell" ? pool.poolState.baseMint : USDC_DEVNET;
                const inputAta = getAssociatedTokenAddressSync(inputMint, owner, false, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);
                const inputBalance = await connection.getTokenAccountBalance(inputAta, "confirmed").catch(() => null);
                if (!inputBalance || BigInt(inputBalance.value.amount) < BigInt(maximumAmountIn.toString())) {
                  throw new Error(`Insufficient ${side === "sell" ? "creator token" : "USDC"} balance.`);
                }
                const transaction = side === "buy" && unit === "minutes"
                  ? await meteora.pool.swap2({
                    owner,
                    payer: owner,
                    pool: discoveredPool.publicKey,
                    swapMode: SwapMode.ExactOut,
                    // Minutes represent creator tokens one-for-one.
                    amountOut: exactTokenAmount!,
                    maximumAmountIn,
                    swapBaseForQuote: false,
                    referralTokenAccount: null,
                  })
                  : await meteora.pool.swap({
                    owner,
                    payer: owner,
                    pool: discoveredPool.publicKey,
                    amountIn: new BN(inputBaseUnits),
                    minimumAmountOut: new BN("1"),
                    swapBaseForQuote: side === "sell",
                    referralTokenAccount: null,
                  });
                const creatorTokenAta = getAssociatedTokenAddressSync(pool.poolState.baseMint, owner, false, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);
                const usdcAta = getAssociatedTokenAddressSync(USDC_DEVNET, owner, false, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);
                transaction.instructions = [
                  createAssociatedTokenAccountIdempotentInstruction(owner, creatorTokenAta, owner, pool.poolState.baseMint, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID),
                  createAssociatedTokenAccountIdempotentInstruction(owner, usdcAta, owner, USDC_DEVNET, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID),
                  ...transaction.instructions,
                ];
                const { blockhash } = await connection.getLatestBlockhash("confirmed");
                transaction.feePayer = owner;
                transaction.recentBlockhash = blockhash;
                console.log("Prepared client-side Meteora swap", {
                  pool: discoveredPool.publicKey.toBase58(),
                  token,
                  wallet: owner.toBase58(),
                  side,
                  amountIn: inputBaseUnits,
                });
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
                  connection,
                  address: solanaWallet.address,
                });
                console.log("Trade signed", { signer: solanaWallet.address });
                const signature = await connection.sendRawTransaction(signed.serialize(), {
                  skipPreflight: false,
                  maxRetries: 3,
                });
                await connection.confirmTransaction(signature, "confirmed");
                console.log("Trade submitted directly to Solana", { signature });
                try {
                  const feeMetrics = await meteora.state.getPoolFeeMetrics(discoveredPool.publicKey);
                  console.info("Meteora trading fee balances after trade", {
                    pool: discoveredPool.publicKey.toBase58(),
                    creatorShareQuoteToken: feeMetrics.current.creatorQuoteFee.toString(),
                    worthShareQuoteToken: feeMetrics.current.partnerQuoteFee.toString(),
                    quoteToken: USDC_DEVNET.toBase58(),
                    status: "pending in Meteora until claimed",
                  });
                } catch (feeError) {
                  console.warn("Could not load trading fee balances after trade", feeError);
                }
                window.dispatchEvent(new Event("worth:portfolio-updated"));
                void refreshUsdcBalance();
                setWalletNotice(
                  `Trade confirmed: ${signature.slice(0, 8)}…`,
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
