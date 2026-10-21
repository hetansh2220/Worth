"use client";

import { FileIcon } from "@phosphor-icons/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Attachment, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle } from "@/components/ui/attachment";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageAvatar, MessageContent, MessageFooter, MessageGroup, MessageHeader } from "@/components/ui/message";
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "@/components/ui/message-scroller";
import type { ChatAttachment } from "@/components/chats/chat-composer";
import { Skeleton } from "@/components/ui/skeleton";

export type ChatMessage = {
  id: string;
  text: string;
  outgoing: boolean;
  senderName?: string;
  avatar?: string;
  time: string;
  attachments?: ChatAttachment[];
};

export function ChatMessages({ messages, name, initials, userAvatar, loading = false, hasMoreOlder = false, loadingOlder = false, onLoadOlder }: { messages: ChatMessage[]; name: string; initials: string; userAvatar?: string; loading?: boolean; hasMoreOlder?: boolean; loadingOlder?: boolean; onLoadOlder?: () => void }) {
  const seenMessageIds = new Set<string>();
  const visibleMessages = messages.filter((message) => {
    if (seenMessageIds.has(message.id)) return false;
    seenMessageIds.add(message.id);
    return true;
  });

  return (
    <MessageScrollerProvider autoScroll defaultScrollPosition="end">
      <MessageScroller>
        <MessageScrollerViewport aria-label={`Conversation with ${name}`} onScroll={(event) => {
          if (event.currentTarget.scrollTop < 80 && hasMoreOlder && !loadingOlder) onLoadOlder?.();
        }}>
          <MessageScrollerContent className="p-4">
            {loadingOlder ? <Skeleton className="mx-auto h-5 w-28 rounded-full" /> : null}
            {loading && <div className="space-y-5"><div className="flex items-center gap-3"><Skeleton className="size-8 rounded-full" /><Skeleton className="h-9 w-36 rounded-2xl" /></div><div className="flex items-center justify-end gap-3"><Skeleton className="h-9 w-44 rounded-2xl" /><Skeleton className="size-8 rounded-full" /></div></div>}
            {!loading && visibleMessages.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Start the conversation with a message.</p> : null}
            {!loading && visibleMessages.map((message) => (
              <MessageScrollerItem key={message.id} messageId={message.id}>
                <MessageGroup>
                  <Message align={message.outgoing ? "end" : "start"}>
                    <MessageAvatar><Avatar>{(message.avatar || (message.outgoing ? userAvatar : undefined)) ? <AvatarImage src={message.avatar || userAvatar} alt="" /> : null}<AvatarFallback className={message.outgoing ? "bg-primary/15 text-foreground" : "bg-muted text-muted-foreground"}>{message.outgoing ? "You" : initials}</AvatarFallback></Avatar></MessageAvatar>
                    <MessageContent>
                      <MessageHeader>{message.outgoing ? "You" : message.senderName || name}</MessageHeader>
                      {message.text ? <Bubble variant={message.outgoing ? "default" : "muted"}><BubbleContent className="whitespace-pre-wrap border-white/5">{message.text}</BubbleContent></Bubble> : null}
                      {message.attachments?.map((attachment) => (
                        <Attachment key={attachment.id}>
                          <AttachmentMedia><FileIcon aria-hidden="true" /></AttachmentMedia>
                          <AttachmentContent>
                            <AttachmentTitle>{attachment.name}</AttachmentTitle>
                            <AttachmentDescription>{Math.max(1, Math.ceil(attachment.size / 1024))} KB · Local preview</AttachmentDescription>
                          </AttachmentContent>
                        </Attachment>
                      ))}
                      <MessageFooter>{message.time}{message.outgoing ? " · Local" : ""}</MessageFooter>
                    </MessageContent>
                  </Message>
                </MessageGroup>
              </MessageScrollerItem>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
