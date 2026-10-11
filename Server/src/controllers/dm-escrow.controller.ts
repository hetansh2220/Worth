import type { Context } from "hono";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { PublicKey, SendTransactionError, Transaction } from "@solana/web3.js";

import { db } from "../db";
import { chatMembers, chats, dmRequests, markets, users } from "../db/schema";
import { createChatMessage } from "../lib/chat/messages";
import { publishChatEvent } from "../lib/chat/pubsub";
import {
  confirmDmOrder,
  getDmConnection,
  prepareDmOrder,
} from "../lib/worth/dm-escrow";
import type { AppEnv } from "../types/app";

const prepareSchema = z.object({
  chatId: z.string().uuid(),
  creatorId: z.string().uuid(),
  content: z.string().trim().min(1).max(2000),
});

const submitSchema = z.object({
  signedTransaction: z.string().min(20),
  chatId: z.string().uuid(),
  creatorId: z.string().uuid(),
  content: z.string().trim().min(1).max(2000),
  orderId: z.string().regex(/^[0-9a-f]{64}$/i),
  requestPda: z.string().min(32).max(44),
  escrowTokenAccount: z.string().min(32).max(44),
  paymentMint: z.string().min(32).max(44),
  amount: z.string().regex(/^\d+$/),
  expiresAt: z.coerce.date(),
});

async function currentUser(privyUserId: string) {
  const [user] = await db.select().from(users).where(eq(users.privyUserId, privyUserId)).limit(1);
  return user;
}

async function getDmContext(chatId: string, buyerId: string, creatorId: string) {
  const [chat] = await db.select({ id: chats.id, type: chats.type })
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.type, "DM")))
    .limit(1);
  if (!chat) return null;

  const members = await db.select({ userId: chatMembers.userId })
    .from(chatMembers).where(eq(chatMembers.chatId, chatId));
  const memberIds = new Set(members.map((member) => member.userId));
  return memberIds.has(buyerId) && memberIds.has(creatorId) ? chat : null;
}

async function getDmMarket(creatorId: string) {
  const [market] = await db.select().from(markets)
    .where(and(eq(markets.userId, creatorId), eq(markets.marketType, "dm")))
    .limit(1);
  return market;
}

export async function prepareDmPayment(c: Context<AppEnv>) {
  const parsed = prepareSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ success: false, message: parsed.error.issues[0]?.message ?? "Invalid DM payment" }, 400);

  try {
    const buyer = await currentUser(c.get("privyUserId"));
    if (!buyer) return c.json({ success: false, message: "Create your user profile first" }, 404);
    const creator = await db.select().from(users).where(eq(users.id, parsed.data.creatorId)).limit(1).then((rows) => rows[0]);
    if (!creator) return c.json({ success: false, message: "Creator not found" }, 404);
    if (creator.id === buyer.id) return c.json({ success: false, message: "You cannot pay yourself" }, 400);
    if (!(await getDmContext(parsed.data.chatId, buyer.id, creator.id))) return c.json({ success: false, message: "DM chat not found" }, 404);

    const market = await getDmMarket(creator.id);
    if (!market || market.accessRule !== "fixed" || !market.priceAmount || Number(market.priceAmount) <= 0) {
      return c.json({ success: false, message: "Creator DM pricing is not configured" }, 400);
    }
    // Paid DMs use the creator token. Keep this server-side rule independent
    // of stale market rows that were created before DM pricing became token-only.
    const paymentMint = creator.token;
    if (!paymentMint) return c.json({ success: false, message: "Creator token is not launched" }, 400);
    if (c.get("walletAddress") !== buyer.walletAddress) {
      return c.json({ success: false, message: "Active wallet does not match your profile wallet" }, 409);
    }
    const buyerBalance = await getDmConnection().getBalance(new PublicKey(c.get("walletAddress")), "confirmed");
    if (buyerBalance < 5_000_000) {
      return c.json({
        success: false,
        message: `Your active Privy wallet needs at least 0.005 SOL for DM escrow account rent and fees. Wallet: ${c.get("walletAddress")}`,
        walletAddress: c.get("walletAddress"),
        balanceSol: buyerBalance / 1_000_000_000,
      }, 400);
    }

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const prepared = await prepareDmOrder({
      buyer: new PublicKey(c.get("walletAddress")),
      creator: new PublicKey(creator.walletAddress),
      mint: new PublicKey(paymentMint),
      amount: market.priceAmount,
      expiresAt,
    });

    return c.json({ success: true, marketType: "dm", paymentType: "token", content: parsed.data.content, creatorId: creator.id, ...prepared }, 200);
  } catch (error) {
    console.error("Prepare DM payment error:", error);
    return c.json({ success: false, message: error instanceof Error ? error.message : "Failed to prepare DM payment" }, 500);
  }
}

export async function submitDmPayment(c: Context<AppEnv>) {
  const parsed = submitSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ success: false, message: parsed.error.issues[0]?.message ?? "Invalid DM payment" }, 400);

  try {
    const buyer = await currentUser(c.get("privyUserId"));
    if (!buyer) return c.json({ success: false, message: "Create your user profile first" }, 404);
    const creator = await db.select().from(users).where(eq(users.id, parsed.data.creatorId)).limit(1).then((rows) => rows[0]);
    if (!creator || !(await getDmContext(parsed.data.chatId, buyer.id, creator.id))) return c.json({ success: false, message: "DM chat not found" }, 404);
    if (c.get("walletAddress") !== buyer.walletAddress) return c.json({ success: false, message: "Active wallet does not match your profile wallet" }, 409);

    const raw = Buffer.from(parsed.data.signedTransaction, "base64");
    const transaction = Transaction.from(raw);
    if (transaction.feePayer?.toBase58() !== c.get("walletAddress")) return c.json({ success: false, message: "Transaction fee payer does not match the buyer wallet" }, 400);
    if (transaction.signatures.some((signature) => !signature.signature)) return c.json({ success: false, message: "Transaction is not fully signed" }, 400);

    const connection = getDmConnection();
    const buyerBalance = await connection.getBalance(new PublicKey(c.get("walletAddress")), "confirmed");
    if (buyerBalance < 5_000_000) {
      return c.json({
        success: false,
        message: `The active Privy wallet has insufficient SOL for DM escrow rent and fees. Wallet: ${c.get("walletAddress")}`,
        walletAddress: c.get("walletAddress"),
        balanceSol: buyerBalance / 1_000_000_000,
      }, 400);
    }
    const signature = await connection.sendRawTransaction(raw, { skipPreflight: false, maxRetries: 3 });
    await connection.confirmTransaction(signature, "confirmed");
    const validOrder = await confirmDmOrder(parsed.data.requestPda, {
      buyer: buyer.walletAddress,
      creator: creator.walletAddress,
      mint: parsed.data.paymentMint,
      amount: parsed.data.amount,
    });
    if (!validOrder) return c.json({ success: false, message: "On-chain DM order could not be verified" }, 400);

    const message = await createChatMessage(parsed.data.chatId, buyer.id, parsed.data.content);
    if (!message) throw new Error("Failed to create the paid DM message");
    const requestId = Number.parseInt(parsed.data.orderId.slice(0, 12), 16);
    const [dmRequest] = await db.insert(dmRequests).values({
      requestId,
      requestPda: parsed.data.requestPda,
      escrowTokenAccount: parsed.data.escrowTokenAccount,
      chatId: parsed.data.chatId,
      messageId: message.id,
      creatorId: creator.id,
      paymentMint: parsed.data.paymentMint,
      amount: parsed.data.amount,
      createTxSignature: signature,
      expiresAt: parsed.data.expiresAt,
      userId: buyer.id,
    }).returning();

    publishChatEvent(parsed.data.chatId, { type: "dm_request.created", dmRequest, message });
    return c.json({ success: true, signature, dmRequest, message }, 201);
  } catch (error) {
    console.error("Submit DM payment error:", error);
    if (error instanceof SendTransactionError) {
      const logs = await error.getLogs(getDmConnection()).catch(() => undefined);
      console.error("DM escrow simulation logs:", logs);
      return c.json({
        success: false,
        message: error.message,
        ...(logs ? { logs } : {}),
      }, 500);
    }
    return c.json({ success: false, message: error instanceof Error ? error.message : "Failed to submit DM payment" }, 500);
  }
}
