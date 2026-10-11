import type { Context } from "hono";
import { isNotNull } from "drizzle-orm";
import { Connection, PublicKey } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { DynamicBondingCurveClient } from "@meteora-ag/dynamic-bonding-curve-sdk";

import { db } from "../db";
import { users } from "../db/schema";
import type { AppEnv } from "../types/app";
import { USDC_DEVNET } from "../lib/meteora/creator-token-launch";

const RPC_URL = process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com";

export async function getMyPortfolio(c: Context<AppEnv>) {
  const walletAddress = c.get("walletAddress");
  if (!walletAddress) return c.json({ success: false, message: "Your Solana wallet is not ready" }, 400);

  try {
    const owner = new PublicKey(walletAddress);
    const connection = new Connection(RPC_URL, "confirmed");
    const [solLamports, tokenAccounts, creatorUsers] = await Promise.all([
      connection.getBalance(owner, "confirmed"),
      connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_PROGRAM_ID }, "confirmed"),
      db.select({ username: users.username, displayName: users.displayName, avatar: users.avatar, token: users.token, poolAddress: users.poolAddress }).from(users).where(isNotNull(users.token)),
    ]);

    const creatorsByMint = new Map(
      creatorUsers.filter((creator) => creator.token && creator.poolAddress).map((creator) => [creator.token as string, creator]),
    );
    const client = new DynamicBondingCurveClient(connection, "confirmed");
    const priceByMint = new Map<string, number>([[USDC_DEVNET.toBase58(), 1]]);
    const poolPrices = await Promise.all(
      [...creatorsByMint.entries()].map(async ([mint, creator]) => {
        try {
          const pool = await client.state.getPool(new PublicKey(creator.poolAddress as string));
          if (!pool) return [mint, 0] as const;
          const baseReserve = Number(pool.poolState.baseReserve.toString());
          const quoteReserve = Number(pool.poolState.quoteReserve.toString());
          const price = baseReserve > 0 ? quoteReserve / baseReserve : 0;
          return [mint, Number.isFinite(price) ? price : 0] as const;
        } catch {
          return [mint, 0] as const;
        }
      }),
    );
    for (const [mint, price] of poolPrices) priceByMint.set(mint, price);

    const holdings = tokenAccounts.value.flatMap((account) => {
      const parsed = account.account.data.parsed?.info as {
        mint?: string;
        tokenAmount?: { amount?: string; decimals?: number; uiAmountString?: string };
      } | undefined;
      const mint = parsed?.mint;
      const amount = Number(parsed?.tokenAmount?.uiAmountString ?? 0);
      if (!mint || !Number.isFinite(amount) || amount <= 0) return [];
      const creator = creatorsByMint.get(mint);
      const price = priceByMint.get(mint) ?? 0;
      const isUsdc = mint === USDC_DEVNET.toBase58();
      return [{
        mint,
        name: isUsdc ? "USD Coin" : creator?.displayName || creator?.username || "Unknown token",
        symbol: isUsdc ? "USDC" : (creator?.username ?? mint.slice(0, 6)).slice(0, 8).toUpperCase(),
        image: creator?.avatar ?? "",
        amount,
        decimals: parsed?.tokenAmount?.decimals ?? 0,
        price,
        value: amount * price,
        username: creator?.username ?? null,
      }];
    }).sort((a, b) => b.value - a.value);

    console.log("Portfolio diagnostics", {
      walletAddress,
      holdings: holdings.map((holding) => ({ mint: holding.mint, symbol: holding.symbol, amount: holding.amount })),
    });

    c.header("Cache-Control", "no-store, max-age=0");
    return c.json({
      success: true,
      walletAddress,
      solBalance: solLamports / 1_000_000_000,
      totalValue: holdings.reduce((total, holding) => total + holding.value, 0),
      holdings,
      timestamp: Date.now(),
    }, 200);
  } catch (error) {
    console.error("Get portfolio error:", error);
    return c.json({ success: false, message: "Failed to load wallet portfolio" }, 500);
  }
}
