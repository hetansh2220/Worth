"use client";

import { useId, useState, type ReactNode } from "react";
import * as anchor from "@coral-xyz/anchor";
import { usePrivy } from "@privy-io/react-auth";
import { useSignTransaction, useSolanaWallets } from "@privy-io/react-auth/solana";
import { Connection, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import BN from "bn.js";
import { XIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createDmChat } from "@/api/chats";
import { adminSignDmPayment, prepareDmPayment, submitDmPayment } from "@/api/dm-requests";
import { usersApi } from "@/api/users";
import { worthIdl } from "@/lib/worth-idl";

export function DirectMessageDialog({ username, creatorId, minutePrice, messagePrice, minutesOwned = 0, children }: {
  username: string;
  creatorId: string;
  minutePrice: number;
  messagePrice: number;
  minutesOwned?: number;
  children: ReactNode;
}) {
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { getAccessToken } = usePrivy();
  const { wallets, ready: walletsReady } = useSolanaWallets();
  const { signTransaction } = useSignTransaction();
  const id = useId();
  const requiredMinutes = minutePrice > 0 ? Math.ceil(messagePrice / minutePrice * 100) / 100 : null;

  return (
    <Dialog>
      <div className="relative rounded-xl">
        {children}
        <DialogTrigger className="absolute inset-0 cursor-pointer rounded-xl outline-none hover:bg-foreground/[0.02] focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Message ${username}`} />
      </div>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl p-6 text-sm sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between gap-4">
            <DialogTitle className="min-w-0 break-words text-xl">Message {username}</DialogTitle>
            <DialogClose
              render={<Button variant="ghost" size="icon" className="size-9 rounded-lg border border-border text-muted-foreground hover:text-foreground" />}
              aria-label="Close"
            >
              <XIcon className="size-5" aria-hidden="true" />
            </DialogClose>
          </div>
          <DialogDescription className="sr-only">Compose a direct message and review the price in minutes.</DialogDescription>
        </DialogHeader>
        <form className="space-y-5" onSubmit={async (event) => {
          event.preventDefault();
          console.log("DM dialog submit clicked", {
            creatorId,
            username,
            messageLength: message.trim().length,
          });
          if (!message.trim()) return;
          setSubmitting(true);
          setNotice("");
          try {
            const token = await getAccessToken();
            if (!token || !walletsReady) throw new Error("Your Privy Solana wallet is not ready.");
            const profile = await usersApi.getMe(token);
            console.info("DM payment started", {
              creatorId,
              chatTarget: username,
              savedWallet: profile.walletAddress,
              linkedWallets: wallets.map((wallet) => wallet.address),
            });
            const connection = new Connection(process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com", "confirmed");
            const usdcMint = new PublicKey("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");
            const fundedWallet = (await Promise.all(wallets.map(async (candidate) => {
              try {
                const accounts = await connection.getParsedTokenAccountsByOwner(new PublicKey(candidate.address), { mint: usdcMint });
                const balance = accounts.value.reduce((total, account) => total + Number(account.account.data.parsed.info.tokenAmount.uiAmountString ?? "0"), 0);
                return balance >= messagePrice ? candidate : null;
              } catch {
                return null;
              }
            }))).find(Boolean);
            const wallet = fundedWallet ?? wallets.find((item) => item.address === profile.walletAddress);
            if (!wallet) throw new Error(`Your saved wallet ${profile.walletAddress} is not available in Privy.`);
            if (wallet.address !== profile.walletAddress) await usersApi.syncWallet(wallet.address, token);
            console.info("DM payment wallet selected", {
              wallet: wallet.address,
              syncedProfileWallet: wallet.address !== profile.walletAddress,
            });
            const chat = await createDmChat(token, { userId: creatorId });
            const prepared = await prepareDmPayment(token, { chatId: chat.chat.id, creatorId, content: message.trim() });
            console.info("DM escrow prepared", {
              chatId: chat.chat.id,
              orderId: prepared.orderId,
              requestPda: prepared.requestPda,
              escrowTokenAccount: prepared.escrowTokenAccount,
              paymentMint: prepared.paymentMint,
              amount: prepared.amount,
              expiresAt: prepared.expiresAt,
            });
            const owner = new PublicKey(wallet.address);
            const readOnlyWallet = {
              publicKey: owner,
              signTransaction: async <T extends Transaction>(transaction: T) => transaction,
              signAllTransactions: async <T extends Transaction[]>(transactions: T) => transactions,
            } as anchor.Wallet;
            const program = new anchor.Program(worthIdl as unknown as anchor.Idl, new anchor.AnchorProvider(connection, readOnlyWallet, { commitment: "confirmed" })) as any;
            const { blockhash } = await connection.getLatestBlockhash("confirmed");
            const transaction = await program.methods
              .createOrder(
                Array.from(Buffer.from(prepared.orderId, "hex")),
                new BN(prepared.amount),
                new BN(prepared.authorityEpoch),
                new BN(Math.floor(new Date(prepared.expiresAt).getTime() / 1000)),
              )
              .accountsStrict({
                config: new PublicKey(prepared.config),
                admin: new PublicKey(prepared.admin),
                buyer: owner,
                creator: new PublicKey(prepared.creator),
                mint: new PublicKey(prepared.paymentMint),
                source: new PublicKey(prepared.source),
                order: new PublicKey(prepared.requestPda),
                vault: new PublicKey(prepared.escrowTokenAccount),
                tokenProgram: TOKEN_PROGRAM_ID,
                associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
                systemProgram: SystemProgram.programId,
              })
              .transaction();
            transaction.feePayer = owner;
            transaction.recentBlockhash = blockhash;
            const adminSigned = await adminSignDmPayment(token, {
              unsignedTransaction: transaction.serialize({ requireAllSignatures: false }).toString("base64"),
              chatId: chat.chat.id,
              creatorId,
              orderId: prepared.orderId,
              requestPda: prepared.requestPda,
              paymentMint: prepared.paymentMint,
              amount: prepared.amount,
              expiresAt: prepared.expiresAt,
            });
            const adminSignedTransaction = Transaction.from(Buffer.from(adminSigned.signedTransaction, "base64"));
            if (adminSignedTransaction.feePayer?.toBase58() !== wallet.address) throw new Error("Transaction payer does not match your active wallet.");
            if (transaction.feePayer?.toBase58() !== wallet.address) throw new Error("Transaction payer does not match your active wallet.");
            const signed = await signTransaction({
              transaction: adminSignedTransaction,
              connection,
              address: wallet.address,
            });
            console.info("DM escrow transaction signed", {
              feePayer: transaction.feePayer?.toBase58(),
              wallet: wallet.address,
            });
            const signature = await connection.sendRawTransaction(signed.serialize(), {
              skipPreflight: false,
              maxRetries: 3,
            });
            await connection.confirmTransaction(signature, "confirmed");
            console.info("DM escrow submitted directly to Solana", { signature });
            const submitted = await submitDmPayment(token, {
              signature,
              chatId: chat.chat.id,
              creatorId,
              content: message.trim(),
              orderId: prepared.orderId,
              requestPda: prepared.requestPda,
              escrowTokenAccount: prepared.escrowTokenAccount,
              paymentMint: prepared.paymentMint,
              amount: prepared.amount,
              expiresAt: prepared.expiresAt,
            });
            console.info("DM escrow submitted", {
              chatId: chat.chat.id,
              requestPda: prepared.requestPda,
              escrowTokenAccount: prepared.escrowTokenAccount,
              signature: submitted.signature,
            });
            window.dispatchEvent(new CustomEvent("worth:chat-updated", { detail: { chatId: chat.chat.id } }));
            setMessage("");
            setNotice("Payment confirmed. Your message was sent.");
          } catch (error) {
            console.error("DM payment failed", error);
            setNotice(error instanceof Error ? error.message : "Could not send the paid message.");
          } finally {
            setSubmitting(false);
          }
        }}>
          <div className="relative">
            <label htmlFor={id} className="sr-only">Message for {username}</label>
            <Textarea id={id} value={message} onChange={(event) => { setMessage(event.target.value); setNotice(""); }} maxLength={1000} required placeholder={`Enter a message for ${username}`} className="min-h-36 resize-y pb-8" aria-describedby={`${id}-count`} />
            <span id={`${id}-count`} className="pointer-events-none absolute bottom-2 right-3 text-xs tabular-nums text-muted-foreground">{message.length} / 1000</span>
          </div>
          <dl className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-muted-foreground">Message price</dt>
              <dd className="tabular-nums">{requiredMinutes === null ? "—" : `${requiredMinutes.toFixed(2)} min`} <span className="text-muted-foreground">~${messagePrice.toFixed(2)}</span></dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Minutes owned</dt>
              <dd className="tabular-nums">{minutesOwned.toFixed(2)} min</dd>
            </div>
          </dl>
          {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
          <Button type="submit" className="h-11 w-full text-base" disabled={!message.trim() || requiredMinutes === null || submitting}>{submitting ? "Confirming…" : "Submit"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
