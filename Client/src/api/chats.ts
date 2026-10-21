import { apiFetch } from "@/lib/api-client";

export type ChatMember = {
  user: { id: string; username: string; displayName: string; avatar: string; bio: string };
  joinedAt: string;
  lastReadAt: string | null;
};

export type Chat = {
  id: string;
  type: "DM" | "GROUP";
  admin: string;
  creatorId: string | null;
  createdAt: string;
  updatedAt: string;
  unreadCount?: number;
  lastReadAt?: string | null;
  members: ChatMember[];
  name?: string;
};

export type ServerChatMessage = {
  id: string;
  chatId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  sender: { id: string; username: string; displayName: string; avatar: string };
};

export type ChatMessagesResponse = {
  success: true;
  messages: ServerChatMessage[];
  olderCursor: string | null;
  newerCursor: string | null;
  hasMoreOlder: boolean;
  hasMoreNewer: boolean;
};

export function createDmChat(token: string, input: { userId: string }) {
  return apiFetch<{ success: true; chat: Chat }>("/chats/dm", { method: "POST", body: JSON.stringify(input) }, token);
}

export function getMyChats(token: string) {
  return apiFetch<{ success: true; chats: Chat[] }>("/chats", {}, token);
}

export function getChatMessages(token: string, chatId: string, options: { limit?: number; before?: string; after?: string } = {}) {
  const params = new URLSearchParams({ limit: String(options.limit ?? 100) });
  if (options.before) params.set("before", options.before);
  if (options.after) params.set("after", options.after);
  return apiFetch<ChatMessagesResponse>(
    `/chats/${chatId}/messages?${params.toString()}`,
    {},
    token,
  );
}

export function markChatRead(token: string, chatId: string) {
  return apiFetch<{ success: true; lastReadAt: string }>(
    `/chats/${chatId}/read`,
    { method: "PATCH" },
    token,
  );
}

export function sendChatMessage(token: string, chatId: string, content: string) {
  return apiFetch<{ success: true; chatMessage: ServerChatMessage }>(
    `/chats/${chatId}/messages`,
    { method: "POST", body: JSON.stringify({ content }) },
    token,
  );
}

export function joinPrivateGroup(token: string, input: { creatorId: string }) {
  return apiFetch<{ success: true; chat: Chat }>("/chats/private-group/join", { method: "POST", body: JSON.stringify(input) }, token);
}
