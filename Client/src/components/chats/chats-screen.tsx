"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useSignTransaction, useSolanaWallets } from "@privy-io/react-auth/solana";
import { Connection, Transaction } from "@solana/web3.js";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChatComposer, type ChatAttachment } from "@/components/chats/chat-composer";
import { ChatMessages, type ChatMessage } from "@/components/chats/chat-messages";
import { ConversationList, type Conversation } from "@/components/chats/conversation-list";
import { getChatMessages, getMyChats, sendChatMessage, type Chat } from "@/api/chats";
import { getMyDmRequests, prepareDmSettlement, submitDmSettlement, type DmRequest } from "@/api/dm-requests";
import { useCurrentUser } from "@/hooks/users";
import { cn } from "@/lib/utils";

function initials(value: string) {
  return value.slice(0, 2).toUpperCase();
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function getConversationName(chat: Chat, currentUserId: string) {
  if (chat.type === "GROUP") {
    const creator = chat.members.find((member) => member.user.id === chat.creatorId)?.user;
    return creator?.displayName || creator?.username || "Private group";
  }
  return chat.members.find((member) => member.user.id !== currentUserId)?.user.username ?? "Direct message";
}

function toConversation(chat: Chat, currentUserId: string): Conversation {
  const other = chat.members.find((member) => member.user.id !== currentUserId)?.user;
  const conversationUser = chat.type === "GROUP"
    ? chat.members.find((member) => member.user.id === chat.creatorId)?.user
    : other;
  return {
    id: chat.id,
    type: chat.type,
    name: getConversationName(chat, currentUserId),
    initials: initials(conversationUser?.displayName || conversationUser?.username || (chat.type === "GROUP" ? "PC" : "DM")),
    unread: chat.unreadCount ?? 0,
    messages: [],
  };
}

export function ChatsScreen() {
  const { getAccessToken } = usePrivy();
  const { wallets, ready: walletsReady } = useSolanaWallets();
  const { signTransaction } = useSignTransaction();
  const { user, loading: userLoading } = useCurrentUser();
  const [chats, setChats] = useState<Chat[]>([]);
  const [dmRequests, setDmRequests] = useState<DmRequest[]>([]);
  const [messages, setMessages] = useState<Record<string, ChatMessage[]>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showThread, setShowThread] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [composerError, setComposerError] = useState("");
  const [refundPending, setRefundPending] = useState(false);
  const lastDmRequestLogKey = useRef("");

  const loadChats = useCallback(async (silent = false) => {
    if (!user || userLoading) return;
    if (!silent) setLoading(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Authentication required");
      const [result, requestResult] = await Promise.all([getMyChats(token), getMyDmRequests(token)]);
      setChats(result.chats);
      setDmRequests(requestResult.dmRequests);
      const requestLogKey = requestResult.dmRequests
        .map((request) => `${request.id}:${request.status}:${request.createTxSignature ?? ""}:${request.completeTxSignature ?? ""}:${request.refundTxSignature ?? ""}`)
        .join("|");
      if (requestLogKey !== lastDmRequestLogKey.current) {
        lastDmRequestLogKey.current = requestLogKey;
        console.info("DM escrow requests loaded", requestResult.dmRequests.map((request) => ({
          id: request.id,
          status: request.status,
          paymentMint: request.paymentMint,
          amount: request.amount,
          requestPda: request.requestPda,
          escrowTokenAccount: request.escrowTokenAccount,
        })));
      }
      setSelectedId((current) => current && result.chats.some((chat) => chat.id === current) ? current : result.chats[0]?.id ?? null);
      setError("");
    } catch (cause) {
      if (!silent) setError(cause instanceof Error ? cause.message : "Could not load chats");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [getAccessToken, user, userLoading]);

  const loadMessages = useCallback(async (chatId: string, silent = false) => {
    try {
      const token = await getAccessToken();
      if (!token) return;
      const result = await getChatMessages(token, chatId);
      setMessages((current) => ({
        ...current,
        [chatId]: result.messages.map((message) => ({
          id: message.id,
          text: message.deletedAt ? "Message deleted" : message.content,
          outgoing: message.sender.id === user?.id,
          time: formatTime(message.createdAt),
        })),
      }));
    } catch (cause) {
      if (!silent) setError(cause instanceof Error ? cause.message : "Could not load messages");
    }
  }, [getAccessToken, user?.id]);

  useEffect(() => { void loadChats(); }, [loadChats]);

  useEffect(() => {
    if (!selectedId) return;
    void loadMessages(selectedId);
    const refresh = () => { void loadChats(true); void loadMessages(selectedId, true); };
    window.addEventListener("worth:chat-updated", refresh);
    const interval = window.setInterval(refresh, 3000);
    return () => {
      window.removeEventListener("worth:chat-updated", refresh);
      window.clearInterval(interval);
    };
  }, [loadChats, loadMessages, selectedId]);

  const conversations = useMemo(() => {
    if (!user) return [];
    return chats.map((chat) => ({ ...toConversation(chat, user.id), messages: messages[chat.id] ?? [] }));
  }, [chats, messages, user]);
  const selected = conversations.find((conversation) => conversation.id === selectedId);

  function selectConversation(id: string) {
    setSelectedId(id);
    setShowThread(true);
  }

  async function sendMessage(text: string, _attachments: ChatAttachment[]) {
    if (!selectedId) return;
    const token = await getAccessToken();
    if (!token) throw new Error("Authentication required");
    setComposerError("");
    const selectedChat = chats.find((chat) => chat.id === selectedId);
    const pendingRequest = dmRequests.find((request) => request.chatId === selectedId && request.status === "pending");
    console.log("Chat send route", {
      selectedId,
      chatType: selectedChat?.type,
      currentUserId: user?.id,
      pendingRequestId: pendingRequest?.id,
      pendingRequestChatId: pendingRequest?.chatId,
      pendingRequestCreatorId: pendingRequest?.creatorId,
      isPendingCreator: pendingRequest?.creatorId === user?.id,
    });

    const isDirectMessage = selectedChat?.type?.toUpperCase() === "DM";
    if (isDirectMessage) {
      if (!pendingRequest || pendingRequest.creatorId !== user?.id) {
        throw new Error("You can send one paid DM only through the creator profile dialog.");
      }
      if (!walletsReady) throw new Error("Your Privy Solana wallet is not ready.");
      const wallet = wallets.find((candidate) => candidate.address === user.walletAddress);
      if (!wallet) throw new Error("Your saved Privy wallet is not available.");
      const prepared = await prepareDmSettlement(token, pendingRequest.id, false);
      console.info("DM settlement prepared", {
        requestId: pendingRequest.id,
        requestPda: pendingRequest.requestPda,
        escrowTokenAccount: pendingRequest.escrowTokenAccount,
        paymentMint: pendingRequest.paymentMint,
        amount: pendingRequest.amount,
        participant: prepared.participant,
        refund: prepared.refund,
      });
      const transaction = Transaction.from(Buffer.from(prepared.transaction, "base64"));
      if (transaction.feePayer?.toBase58() !== wallet.address) throw new Error("Settlement wallet does not match the creator wallet.");
      const signed = await signTransaction({
        transaction,
        connection: new Connection(process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com", "confirmed"),
        address: wallet.address,
      });
      console.info("DM settlement transaction signed", {
        requestId: pendingRequest.id,
        wallet: wallet.address,
      });
      const submitted = await submitDmSettlement(token, pendingRequest.id, {
        refund: false,
        content: text,
        signedTransaction: Buffer.from(signed.serialize()).toString("base64"),
      });
      console.info("DM settlement submitted", {
        requestId: pendingRequest.id,
        signature: submitted.signature,
        destination: wallet.address,
        paymentMint: pendingRequest.paymentMint,
        amount: pendingRequest.amount,
      });
      window.dispatchEvent(new CustomEvent("worth:chat-updated", { detail: { chatId: selectedId } }));
      return;
    }

    await sendChatMessage(token, selectedId, text);
    await loadMessages(selectedId, true);
    void loadChats(true);
  }

  if (userLoading || loading) return <main className="flex h-svh items-center justify-center text-sm text-muted-foreground">Loading chats…</main>;
  if (error) return <main className="flex h-svh items-center justify-center p-6 text-sm text-destructive">{error}</main>;
  if (!selected) return <main className="flex h-svh items-center justify-center p-6 text-sm text-muted-foreground">No chats yet. Start a DM from a creator profile.</main>;

  const selectedRequest = dmRequests.find((request) => request.chatId === selected.id);
  const selectedIsDirectMessage = selected.type?.toUpperCase() === "DM";
  const buyerCannotReply = selectedIsDirectMessage && selectedRequest?.userId === user?.id;
  const creatorCanRelease = selectedIsDirectMessage && selectedRequest?.status === "pending" && selectedRequest.creatorId === user?.id;
  const composerDisabledMessage = buyerCannotReply
    ? "This DM has already been sent. The creator can reply here."
    : selectedIsDirectMessage && !creatorCanRelease
      ? "Paid messages can only be sent through the creator profile dialog."
      : "";

  async function refundExpiredRequest() {
    if (!selectedRequest || selectedRequest.status !== "pending" || new Date(selectedRequest.expiresAt) > new Date()) return;
    setRefundPending(true);
    setComposerError("");
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Authentication required");
      if (!walletsReady) throw new Error("Your Privy Solana wallet is not ready.");
      const wallet = wallets.find((candidate) => candidate.address === user?.walletAddress);
      if (!wallet) throw new Error("Your saved Privy wallet is not available.");
      const prepared = await prepareDmSettlement(token, selectedRequest.id, true);
      const transaction = Transaction.from(Buffer.from(prepared.transaction, "base64"));
      const signed = await signTransaction({
        transaction,
        connection: new Connection(process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com", "confirmed"),
        address: wallet.address,
      });
      await submitDmSettlement(token, selectedRequest.id, {
        refund: true,
        signedTransaction: Buffer.from(signed.serialize()).toString("base64"),
      });
      window.dispatchEvent(new CustomEvent("worth:chat-updated", { detail: { chatId: selectedId } }));
    } catch (cause) {
      setComposerError(cause instanceof Error ? cause.message : "Could not refund the expired DM.");
    } finally {
      setRefundPending(false);
    }
  }

  const refundAvailable = buyerCannotReply && selectedRequest?.status === "pending" && new Date(selectedRequest.expiresAt) <= new Date();

  return (
    <main className="h-svh min-h-0">
      <Card className="grid h-full min-h-0 gap-0 rounded-none py-0 md:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className={cn("min-h-0 flex-col bg-card/60 md:flex md:border-r md:border-white/5", showThread ? "hidden" : "flex")}>
          <ConversationList conversations={conversations} selectedId={selected.id} onSelect={selectConversation} />
        </aside>
        <section aria-label={`Chat with ${selected.name}`} className={cn("min-h-0 min-w-0 flex-col bg-background md:flex", showThread ? "flex" : "hidden")}>
          <header className="flex h-16 shrink-0 items-center gap-3 border-b border-white/5 bg-card/60 px-4">
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Back to conversations" onClick={() => setShowThread(false)}><ArrowLeftIcon aria-hidden="true" /></Button>
            <Avatar><AvatarFallback className="bg-muted text-foreground">{selected.initials}</AvatarFallback></Avatar>
            <h2 className="min-w-0 flex-1 truncate font-medium">{selected.name}</h2>
            <Badge variant="outline" className="border-white/10 text-muted-foreground">{selected.messages.length} messages</Badge>
          </header>
          <div className="min-h-0 flex-1"><ChatMessages key={selected.id} messages={selected.messages} name={selected.name} initials={selected.initials} /></div>
          {composerError ? <p role="alert" className="px-4 py-2 text-sm text-destructive">{composerError}</p> : null}
          {buyerCannotReply || (selectedIsDirectMessage && !creatorCanRelease) ? (
            <div className="border-t border-white/5 bg-card/60 p-4 text-center text-sm text-muted-foreground">
              <p>{refundAvailable ? "This DM expired without a reply." : composerDisabledMessage}</p>
              {refundAvailable ? <Button type="button" variant="outline" className="mt-3" disabled={refundPending} onClick={() => void refundExpiredRequest()}>{refundPending ? "Refunding…" : "Refund payment"}</Button> : null}
            </div>
          ) : (
            <ChatComposer key={selected.id} onSend={sendMessage} onError={(cause) => setComposerError(cause instanceof Error ? cause.message : "Could not send message")} />
          )}
        </section>
      </Card>
    </main>
  );
}
