"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useSignTransaction, useSolanaWallets } from "@privy-io/react-auth/solana";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Connection, Transaction } from "@solana/web3.js";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChatComposer, type ChatAttachment } from "@/components/chats/chat-composer";
import { ChatMessages, type ChatMessage } from "@/components/chats/chat-messages";
import { ConversationList, type Conversation } from "@/components/chats/conversation-list";
import { getChatMessages, getMyChats, markChatRead, sendChatMessage, type Chat, type ChatMessagesResponse, type ServerChatMessage } from "@/api/chats";
import { getMyDmRequests, prepareDmSettlement, submitDmSettlement } from "@/api/dm-requests";
import { useCurrentUser } from "@/hooks/users";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

function initials(value: string) {
  return value.slice(0, 2).toUpperCase();
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(/\/$/, "");
const WS_URL = API_URL.replace(/^http/, "ws");

function getConversationName(chat: Chat, currentUserId: string) {
  if (chat.type === "GROUP") {
    const creator = chat.members.find((member) => member.user.id === chat.creatorId)?.user;
    const firstName = creator?.displayName?.trim().split(/\s+/)[0];
    return firstName ? `${firstName}'s group` : creator?.username || "Private group";
  }
  return chat.members.find((member) => member.user.id !== currentUserId)?.user.username ?? "Direct message";
}

function toChatMessage(message: {
  id: string;
  content: string;
  createdAt: string;
  deletedAt: string | null;
  sender: { id: string; displayName?: string; username?: string; avatar?: string };
}, currentUserId?: string): ChatMessage {
  return {
    id: message.id,
    text: message.deletedAt ? "Message deleted" : message.content,
    outgoing: message.sender.id === currentUserId,
    senderName: message.sender.displayName || message.sender.username,
    avatar: message.sender.avatar,
    time: formatTime(message.createdAt),
  };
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
    avatar: conversationUser?.avatar,
    initials: initials(conversationUser?.displayName || conversationUser?.username || (chat.type === "GROUP" ? "PC" : "DM")),
    unread: chat.unreadCount ?? 0,
    messages: [],
  };
}

function uniqueMessages(messages: ChatMessage[]) {
  const seen = new Set<string>();
  return messages.filter((message) => {
    if (seen.has(message.id)) return false;
    seen.add(message.id);
    return true;
  });
}

function uniqueServerMessages(messages: ServerChatMessage[]) {
  const seen = new Set<string>();
  return messages.filter((message) => {
    if (seen.has(message.id)) return false;
    seen.add(message.id);
    return true;
  });
}

export function ChatsScreen() {
  const { getAccessToken } = usePrivy();
  const { wallets, ready: walletsReady } = useSolanaWallets();
  const { signTransaction } = useSignTransaction();
  const { user, loading: userLoading } = useCurrentUser();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showThread, setShowThread] = useState(false);
  const [messagesLoadingOlder, setMessagesLoadingOlder] = useState(false);
  const [latestMessages, setLatestMessages] = useState<Record<string, ChatMessage>>({});
  const [composerError, setComposerError] = useState("");
  const [refundPending, setRefundPending] = useState(false);
  const pendingMessages = useRef<Record<string, ChatMessage[]>>({});
  const queryClient = useQueryClient();

  const chatsQuery = useQuery({
    queryKey: ["chats", user?.id],
    enabled: Boolean(user && !userLoading),
    queryFn: async () => {
      const token = await getAccessToken();
      if (!token) throw new Error("Authentication required");
      return getMyChats(token);
    },
  });
  const chats = chatsQuery.data?.chats ?? [];
  const chatIdsKey = chats.map((chat) => chat.id).join(",");

  const dmRequestsQuery = useQuery({
    queryKey: ["dm-requests", user?.id],
    enabled: Boolean(user && !userLoading),
    queryFn: async () => {
      const token = await getAccessToken();
      if (!token) throw new Error("Authentication required");
      return getMyDmRequests(token);
    },
  });
  const dmRequests = dmRequestsQuery.data?.dmRequests ?? [];

  const messagesQuery = useQuery({
    queryKey: ["chat-messages", selectedId, user?.id],
    enabled: Boolean(selectedId && user),
    queryFn: async () => {
      const token = await getAccessToken();
      if (!token || !selectedId) throw new Error("Authentication required");
      return getChatMessages(token, selectedId);
    },
    select: (result) => ({
      ...result,
      messages: uniqueMessages(result.messages.map((message) => toChatMessage(message, user?.id))),
    }),
  });
  const messages = messagesQuery.data?.messages ?? [];
  const messagePagination = messagesQuery.data
    ? { olderCursor: messagesQuery.data.olderCursor, hasMoreOlder: messagesQuery.data.hasMoreOlder }
    : undefined;
  const loading = userLoading || chatsQuery.isLoading;
  const messagesLoading = messagesQuery.isLoading;
  const chatError = chatsQuery.error instanceof Error ? chatsQuery.error.message : "";

  useEffect(() => {
    setSelectedId((current) => current && chats.some((chat) => chat.id === current) ? current : chats[0]?.id ?? null);
  }, [chats]);

  const loadOlderMessages = useCallback(async (chatId: string) => {
    const pagination = chatId === selectedId ? messagePagination : undefined;
    if (!pagination?.hasMoreOlder || !pagination.olderCursor || messagesLoadingOlder) return;
    setMessagesLoadingOlder(true);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const result = await getChatMessages(token, chatId, { before: pagination.olderCursor });
      queryClient.setQueryData(["chat-messages", chatId, user?.id], (current: ChatMessagesResponse | undefined) => current ? {
        ...current,
        messages: uniqueServerMessages([...result.messages, ...current.messages]),
        olderCursor: result.olderCursor,
        hasMoreOlder: result.hasMoreOlder,
      } : current);
    } catch (cause) {
      setComposerError(cause instanceof Error ? cause.message : "Could not load older messages");
    } finally {
      setMessagesLoadingOlder(false);
    }
  }, [getAccessToken, messagePagination, messagesLoadingOlder, queryClient, selectedId, user?.id]);

  const markSelectedChatRead = useCallback(async (chatId: string) => {
    // Clear the badge immediately; the server update follows in the background.
    queryClient.setQueryData(["chats", user?.id], (current: { success: true; chats: Chat[] } | undefined) => current ? ({
      ...current,
      chats: current.chats.map((chat) => (
      chat.id === chatId ? { ...chat, unreadCount: 0 } : chat
      )),
    }) : current);

    try {
      const token = await getAccessToken();
      if (!token) return;
      await markChatRead(token, chatId);
    } catch (cause) {
      // The local state is still useful for the current view, while the next
      // chat refresh will restore the server count if the request failed.
      console.warn("Could not mark chat as read", cause);
    }
  }, [getAccessToken, queryClient, user?.id]);

  useEffect(() => {
    if (!user || !chatIdsKey) return;
    if (selectedId) void markSelectedChatRead(selectedId);
    const activeSelectedId = selectedId;
    let disposed = false;
    const chatIds = chatIdsKey.split(",");
    const sockets = new Map<string, WebSocket>();
    const reconnectTimers = new Map<string, number>();

    const applyRealtimeMessage = (chatId: string, event: MessageEvent<string>) => {
      let parsed: { type?: string; message?: ServerChatMessage };
      try {
        parsed = JSON.parse(event.data) as { type?: string; message?: ServerChatMessage };
      } catch {
        return;
      }
      if (!parsed.message || !["message.created", "message.updated", "message.deleted"].includes(parsed.type ?? "")) return;

      const nextMessage = toChatMessage(parsed.message, user?.id);
      setLatestMessages((current) => ({ ...current, [chatId]: nextMessage }));

      if (chatId === activeSelectedId) {
        queryClient.setQueryData(["chat-messages", chatId, user.id], (current: ChatMessagesResponse | undefined) => {
          if (!current) return current;
          const existing = current.messages;
          if (parsed.type === "message.created") {
            if (existing.some((message) => message.id === nextMessage.id)) return current;
            return { ...current, messages: uniqueServerMessages([...existing, parsed.message!]) };
          }
          return {
            ...current,
            messages: existing.map((message) => message.id === nextMessage.id ? parsed.message! : message),
          };
        });
      }

      if (parsed.type === "message.created" && chatId !== activeSelectedId) {
        queryClient.setQueryData(["chats", user.id], (current: { success: true; chats: Chat[] } | undefined) => current ? ({
          ...current,
          chats: current.chats.map((chat) => chat.id === chatId
            ? { ...chat, unreadCount: (chat.unreadCount ?? 0) + 1, updatedAt: parsed.message?.createdAt ?? chat.updatedAt }
            : chat),
        }) : current);
      }

      if (parsed.type === "message.created") {
        pendingMessages.current[chatId] = (pendingMessages.current[chatId] ?? [])
          .filter((message) => message.id !== parsed.message?.id);
      }
    };

    const connect = async (chatId: string) => {
      const token = await getAccessToken();
      if (!token || disposed) return;
      const socket = new WebSocket(`${WS_URL}/chats/${chatId}/ws`, [`privy-token.${token}`]);
      sockets.set(chatId, socket);
      socket.onmessage = (event) => applyRealtimeMessage(chatId, event);
      socket.onclose = () => {
        sockets.delete(chatId);
        if (!disposed) reconnectTimers.set(chatId, window.setTimeout(() => void connect(chatId), 3000));
      };
    };

    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: ["chats", user.id] });
      void queryClient.invalidateQueries({ queryKey: ["dm-requests", user.id] });
      if (activeSelectedId) void queryClient.invalidateQueries({ queryKey: ["chat-messages", activeSelectedId, user.id] });
    };
    window.addEventListener("worth:chat-updated", refresh);
    for (const chatId of chatIds) void connect(chatId);
    return () => {
      disposed = true;
      window.removeEventListener("worth:chat-updated", refresh);
      for (const timer of reconnectTimers.values()) window.clearTimeout(timer);
      for (const socket of sockets.values()) socket.close();
      sockets.clear();
    };
  }, [chatIdsKey, getAccessToken, markSelectedChatRead, queryClient, selectedId, user]);

  const conversations = useMemo(() => {
    if (!user) return [];
    return chats.map((chat) => ({
      ...toConversation(chat, user.id),
      messages: chat.id === selectedId ? messages : latestMessages[chat.id] ? [latestMessages[chat.id]] : [],
    }));
  }, [chats, latestMessages, messages, selectedId, user]);
  const selected = conversations.find((conversation) => conversation.id === selectedId);

  function selectConversation(id: string) {
    setSelectedId(id);
    setShowThread(true);
  }

  async function sendMessage(text: string, attachments: ChatAttachment[]) {
    void attachments;
    if (!selectedId || !user) return;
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
      const settlementConnection = new Connection(process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com", "confirmed");
      const signature = await settlementConnection.sendRawTransaction(signed.serialize(), { skipPreflight: false, maxRetries: 3 });
      await settlementConnection.confirmTransaction(signature, "confirmed");
      console.info("DM settlement transaction signed", {
        requestId: pendingRequest.id,
        wallet: wallet.address,
      });
      const submitted = await submitDmSettlement(token, pendingRequest.id, {
        refund: false,
        content: text,
        signature,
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

    const optimisticId = `optimistic-${crypto.randomUUID()}`;
    const optimisticMessage: ChatMessage = {
      id: optimisticId,
      text,
      outgoing: true,
      avatar: user?.avatar,
      time: formatTime(new Date().toISOString()),
    };
    pendingMessages.current[selectedId] = [
      ...(pendingMessages.current[selectedId] ?? []),
      optimisticMessage,
    ];
    const optimisticServerMessage: ServerChatMessage = {
      id: optimisticId,
      chatId: selectedId,
      content: text,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      editedAt: null,
      deletedAt: null,
      sender: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar,
      },
    };
    const messagesQueryKey = ["chat-messages", selectedId, user.id] as const;
    await queryClient.cancelQueries({ queryKey: messagesQueryKey });
    queryClient.setQueryData(messagesQueryKey, (current: ChatMessagesResponse | undefined): ChatMessagesResponse => ({
      success: true,
      messages: uniqueServerMessages([...(current?.messages ?? []), optimisticServerMessage]),
      olderCursor: current?.olderCursor ?? null,
      newerCursor: current?.newerCursor ?? null,
      hasMoreOlder: current?.hasMoreOlder ?? false,
      hasMoreNewer: current?.hasMoreNewer ?? false,
    }));

    try {
      const result = await sendChatMessage(token, selectedId, text);
      pendingMessages.current[selectedId] = (pendingMessages.current[selectedId] ?? [])
        .filter((message) => message.id !== optimisticId);
      queryClient.setQueryData(messagesQueryKey, (current: ChatMessagesResponse | undefined) => current ? {
        ...current,
        messages: current.messages.map((message) => message.id === optimisticId ? result.chatMessage : message),
      } : current);
      void queryClient.invalidateQueries({ queryKey: ["chats", user?.id] });
    } catch (cause) {
      pendingMessages.current[selectedId] = (pendingMessages.current[selectedId] ?? [])
        .filter((message) => message.id !== optimisticId);
      queryClient.setQueryData(messagesQueryKey, (current: ChatMessagesResponse | undefined) => current ? {
        ...current,
        messages: current.messages.filter((message) => message.id !== optimisticId),
      } : current);
      throw cause;
    }
  }

  if (userLoading || loading) return (
    <main className="h-svh min-h-0">
      <Card className="grid h-full min-h-0 gap-0 rounded-none py-0 md:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="flex min-h-0 flex-col border-r border-white/5 bg-card/60"><ConversationList conversations={[]} selectedId="" onSelect={() => undefined} loading /></aside>
        <section className="hidden min-h-0 min-w-0 flex-col bg-background md:flex"><header className="flex h-16 shrink-0 items-center gap-3 border-b border-white/5 bg-card/60 px-4"><Skeleton className="size-10 rounded-full" /><Skeleton className="h-5 w-32" /></header><div className="min-h-0 flex-1 p-4"><ChatMessages messages={[]} name="" initials="" userAvatar={user?.avatar} loading /></div><div className="h-16 border-t border-white/5 bg-card/60" /></section>
      </Card>
    </main>
  );
  if (chatError) return <main className="flex h-svh items-center justify-center p-6 text-sm text-destructive">{chatError}</main>;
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
      const settlementConnection = new Connection(process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com", "confirmed");
      const signature = await settlementConnection.sendRawTransaction(signed.serialize(), { skipPreflight: false, maxRetries: 3 });
      await settlementConnection.confirmTransaction(signature, "confirmed");
      await submitDmSettlement(token, selectedRequest.id, {
        refund: true,
        signature,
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
            <Avatar>{selected.avatar ? <AvatarImage src={selected.avatar} alt="" /> : null}<AvatarFallback className="bg-muted text-foreground">{selected.initials}</AvatarFallback></Avatar>
            <h2 className="min-w-0 flex-1 truncate font-medium">{selected.name}</h2>
            <Badge variant="outline" className="border-white/10 text-muted-foreground">{selected.messages.length} messages</Badge>
          </header>
          <div className="min-h-0 flex-1"><ChatMessages key={selected.id} messages={selected.messages} name={selected.name} initials={selected.initials} userAvatar={user?.avatar} loading={messagesLoading} hasMoreOlder={messagePagination?.hasMoreOlder} loadingOlder={messagesLoadingOlder} onLoadOlder={() => void loadOlderMessages(selected.id)} /></div>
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
