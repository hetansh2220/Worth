"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    BadgeCheck,
    Calendar,
    CheckCheck,
    Clock,
    Info,
    Lock,
    MessageSquare,
    Paperclip,
    Search,
    Send,
    ShieldCheck,
    Users,
    X,
} from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { cn } from "cn";

import { PageSpinner } from "@/components/layout/page-spinner";
import { Sparkline } from "@/components/home/sparkline";
import { formatChange } from "@/components/home/utils";
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { getCreatorByUsername } from "@/data/creators";

type ConversationType = "direct" | "community";
type ListFilter = "all" | ConversationType;

interface ConversationItem {
    id: string;
    type: ConversationType;
    name: string;
    username?: string;
    image: string;
    rate?: string;
    change?: number;
    online?: boolean;
    membersCount?: number;
    lastMessage: string;
    time: string;
    unreadCount?: number;
}

interface ChatMessage {
    id: string;
    sender: "me" | "them";
    author?: string;
    text: string;
    time: string;
}

// Minutes a DM costs, and the minimum held to join a holder group.
const DM_COST_MINUTES = 1;
const GROUP_MIN_HOLD = 15;

const LIST_FILTERS: { value: ListFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "direct", label: "1-on-1" },
    { value: "community", label: "Groups" },
];

const mockConversations: ConversationItem[] = [
    {
        id: "mira",
        type: "direct",
        name: "Mira Okonkwo",
        username: "mira",
        image: "https://pbs.twimg.com/profile_images/2075257710715781123/74AtQPd6_400x400.jpg",
        rate: "$78.60",
        change: 6.2,
        online: true,
        lastMessage: "Looking forward to our scheduled session!",
        time: "12m",
        unreadCount: 1,
    },
    {
        id: "devr",
        type: "direct",
        name: "Dev Raman",
        username: "devr",
        image: "https://pbs.twimg.com/profile_images/1984256809427955712/H9T9bSeV_400x400.jpg",
        rate: "$54.20",
        change: -2.4,
        lastMessage: "Sent over the architectural notes on time tokens.",
        time: "2h",
    },
    {
        id: "worth-alpha",
        type: "community",
        name: "WORTH Alpha Club",
        image: "https://pbs.twimg.com/profile_images/1984019963955527680/EHTsBrCQ_400x400.jpg",
        membersCount: 382,
        lastMessage: "Elena: Just updated my minute availability tiers!",
        time: "45m",
        unreadCount: 3,
    },
    {
        id: "solana-builders",
        type: "community",
        name: "Solana Builders Guild",
        image: "https://pbs.twimg.com/profile_images/2063909240755159040/tDvFMTN-_400x400.jpg",
        membersCount: 146,
        lastMessage: "Kenji: Anyone reviewing the latest escrow smart contracts?",
        time: "1d",
    },
];

// Minutes the current user holds per conversation (mock wallet state).
const initialBalances: Record<string, number> = {
    mira: 12,
    devr: 0,
    "worth-alpha": 20,
    "solana-builders": 18,
};

const initialMessages: Record<string, ChatMessage[]> = {
    mira: [
        { id: "1", sender: "them", text: "Hi there! I saw you picked up some of my minutes.", time: "10:24" },
        { id: "2", sender: "them", text: "Happy to help — what are you working on?", time: "10:24" },
        {
            id: "3",
            sender: "me",
            text: "Hey Mira! Looking to book 30 minutes to discuss AI product strategy.",
            time: "10:28",
        },
        { id: "4", sender: "them", text: "Sounds great! Looking forward to our scheduled session!", time: "10:32" },
    ],
    devr: [
        { id: "1", sender: "them", text: "Sent over the architectural notes on time tokens.", time: "08:15" },
    ],
    "worth-alpha": [
        { id: "1", sender: "them", author: "Kenji", text: "gm holders 👋", time: "09:02" },
        { id: "2", sender: "them", author: "Elena", text: "Just updated my minute availability tiers!", time: "09:40" },
    ],
    "solana-builders": [
        {
            id: "1",
            sender: "them",
            author: "Kenji",
            text: "Anyone reviewing the latest escrow smart contracts?",
            time: "Yesterday",
        },
    ],
};

function initials(name: string) {
    return name
        .split(" ")
        .map((part) => part.charAt(0))
        .slice(0, 2)
        .join("")
        .toUpperCase();
}

// shadcn Avatar with the app's rounded-square look and an optional online dot.
function ChatAvatar({
    src,
    name,
    online,
    className,
}: {
    src?: string;
    name: string;
    online?: boolean;
    className?: string;
}) {
    return (
        <Avatar className={cn("size-10 rounded-xl after:rounded-xl", className)}>
            {src ? <AvatarImage src={src} alt={name} className="rounded-xl" /> : null}
            <AvatarFallback className="rounded-xl bg-primary/10 text-xs font-semibold text-primary">
                {initials(name)}
            </AvatarFallback>
            {online ? (
                <AvatarBadge className="size-3 bg-[#22C55E] ring-[#0D0D0F]" aria-label="Online" />
            ) : null}
        </Avatar>
    );
}

export default function ChatPage() {
    const router = useRouter();
    const { ready, authenticated } = usePrivy();
    const [listFilter, setListFilter] = useState<ListFilter>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [activeChatId, setActiveChatId] = useState<string>("mira");
    // Below md only one pane fits: the list, or the open conversation.
    const [isConversationOpen, setIsConversationOpen] = useState(false);
    const [isInfoOpen, setIsInfoOpen] = useState(true);
    const [inputText, setInputText] = useState("");
    const [balances, setBalances] = useState(initialBalances);
    const [messagesMap, setMessagesMap] = useState(initialMessages);
    const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
    const streamEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (ready && !authenticated) {
            router.replace("/");
        }
    }, [authenticated, ready, router]);

    const activeChat = mockConversations.find((c) => c.id === activeChatId) ?? mockConversations[0];
    const currentMessages = messagesMap[activeChatId] ?? [];
    const balance = balances[activeChatId] ?? 0;
    const isDirect = activeChat.type === "direct";
    const canSend = isDirect ? balance >= DM_COST_MINUTES : balance >= GROUP_MIN_HOLD;
    const creatorProfile = activeChat.username ? getCreatorByUsername(activeChat.username) : undefined;

    // Keep the newest message in view.
    useEffect(() => {
        streamEndRef.current?.scrollIntoView({ block: "end" });
    }, [activeChatId, currentMessages.length, isConversationOpen]);

    const filteredConversations = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return mockConversations.filter((c) => {
            if (listFilter !== "all" && c.type !== listFilter) return false;
            if (!query) return true;
            return c.name.toLowerCase().includes(query) || (c.username?.toLowerCase().includes(query) ?? false);
        });
    }, [listFilter, searchQuery]);

    const openConversation = (id: string) => {
        setActiveChatId(id);
        setIsConversationOpen(true);
        setReadIds((prev) => new Set(prev).add(id));
    };

    const handleSendMessage = (e?: React.FormEvent) => {
        e?.preventDefault();
        const text = inputText.trim();
        if (!text || !canSend) return;

        const newMsg: ChatMessage = {
            id: String(Date.now()),
            sender: "me",
            text,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }),
        };

        setMessagesMap((prev) => ({
            ...prev,
            [activeChatId]: [...(prev[activeChatId] ?? []), newMsg],
        }));
        if (isDirect) {
            setBalances((prev) => ({ ...prev, [activeChatId]: prev[activeChatId] - DM_COST_MINUTES }));
        }
        setInputText("");
    };

    if (ready && !authenticated) {
        return <PageSpinner label="Redirecting" />;
    }

    return (
        <TooltipProvider>
            <main>
                {/* Edge-to-edge: fills everything between the shell header and the phone tab bar. */}
                <div
                    className={cn(
                        "grid h-[calc(100dvh-var(--shell-header-height)-var(--shell-footer-height,0px))] min-h-[440px] grid-cols-1 overflow-hidden bg-[#0D0D0F] md:grid-cols-[320px_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)]",
                        isInfoOpen && "xl:grid-cols-[340px_minmax(0,1fr)_300px]",
                    )}
                >
                    {/* LEFT: CONVERSATION LIST */}
                    <aside
                        aria-label="Conversations"
                        className={cn(
                            "min-h-0 flex-col border-r border-border md:flex",
                            isConversationOpen ? "hidden" : "flex",
                        )}
                    >
                        <div className="space-y-3 border-b border-border p-3.5">
                            <div className="flex items-center justify-between">
                                <h1 className="text-base font-semibold text-[#F5F7FA]">Messages</h1>
                                <span className="text-[11px] text-[#8B9099]">
                                    {mockConversations.length} chats
                                </span>
                            </div>

                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#8B9099]" />
                                <Input
                                    type="search"
                                    aria-label="Search chats"
                                    placeholder="Search chats or communities..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="h-9 w-full border border-border bg-[#121316] pl-9 pr-3 text-xs placeholder:text-[#8B9099] focus-visible:border-primary/40 sm:h-9 sm:text-xs"
                                />
                            </div>

                            <Tabs
                                value={listFilter}
                                onValueChange={(value) => setListFilter(value as ListFilter)}
                            >
                                <TabsList className="h-8 w-full rounded-xl border border-border bg-[#151518] p-1">
                                    {LIST_FILTERS.map((filter) => (
                                        <TabsTrigger
                                            key={filter.value}
                                            value={filter.value}
                                            className="rounded-lg text-[11px] data-active:bg-[#24262B] data-active:text-[#F5F7FA] dark:data-active:border-transparent dark:data-active:bg-[#24262B]"
                                        >
                                            {filter.label}
                                        </TabsTrigger>
                                    ))}
                                </TabsList>
                            </Tabs>
                        </div>

                        <ScrollArea className="min-h-0 flex-1">
                            <ul className="space-y-0.5 p-2">
                                {filteredConversations.length === 0 ? (
                                    <li className="flex flex-col items-center px-4 py-12 text-center">
                                        <Search className="size-5 text-[#555A63]" />
                                        <p className="mt-2 text-xs text-[#8B9099]">
                                            No chats match “{searchQuery}”.
                                        </p>
                                    </li>
                                ) : null}

                                {filteredConversations.map((item) => {
                                    const isSelected = item.id === activeChatId;
                                    const unread = readIds.has(item.id) ? 0 : item.unreadCount;
                                    return (
                                        <li key={item.id}>
                                            <button
                                                type="button"
                                                onClick={() => openConversation(item.id)}
                                                aria-current={isSelected ? "true" : undefined}
                                                className={cn(
                                                    "flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                                                    isSelected ? "bg-[#151518]" : "hover:bg-[#121316]",
                                                )}
                                            >
                                                <div className="relative shrink-0">
                                                    <ChatAvatar src={item.image} name={item.name} online={item.online} />
                                                    {item.type === "community" ? (
                                                        <span className="absolute -bottom-1 -right-1 z-10 flex size-4 items-center justify-center rounded-full border border-border bg-[#151518] text-primary">
                                                            <Users className="size-2.5" />
                                                        </span>
                                                    ) : null}
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div className="flex min-w-0 items-center gap-1">
                                                            <p
                                                                className={cn(
                                                                    "truncate text-[13px] text-[#F5F7FA]",
                                                                    unread ? "font-semibold" : "font-medium",
                                                                )}
                                                            >
                                                                {item.name}
                                                            </p>
                                                            {item.type === "direct" ? (
                                                                <BadgeCheck className="size-3 shrink-0 text-primary" />
                                                            ) : null}
                                                        </div>
                                                        <span className="shrink-0 text-[10px] text-[#8B9099]">
                                                            {item.time}
                                                        </span>
                                                    </div>
                                                    <div className="mt-0.5 flex min-w-0 items-center justify-between gap-2">
                                                        <p
                                                            className={cn(
                                                                "truncate text-[11px]",
                                                                unread ? "text-[#C9CDD4]" : "text-[#8B9099]",
                                                            )}
                                                        >
                                                            {item.lastMessage}
                                                        </p>
                                                        {unread ? (
                                                            <Badge
                                                                className="h-4 min-w-4 px-1 text-[10px] font-bold"
                                                                aria-label={`${unread} unread`}
                                                            >
                                                                {unread}
                                                            </Badge>
                                                        ) : (
                                                            <span className="shrink-0 text-[10px] tabular-nums text-[#555A63]">
                                                                {balances[item.id] ?? 0} min
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </ScrollArea>
                    </aside>

                    {/* CENTER: CONVERSATION */}
                    <section
                        aria-label={`Conversation with ${activeChat.name}`}
                        className={cn(
                            "min-h-0 min-w-0 flex-col bg-background md:flex",
                            isConversationOpen ? "flex" : "hidden",
                        )}
                    >
                        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-[#0D0D0F] px-3 sm:px-4">
                            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    onClick={() => setIsConversationOpen(false)}
                                    aria-label="Back to conversations"
                                    className="shrink-0 md:hidden"
                                >
                                    <ArrowLeft className="size-4" />
                                </Button>
                                <ChatAvatar
                                    src={activeChat.image}
                                    name={activeChat.name}
                                    online={activeChat.online}
                                    className="size-9"
                                />
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <h2 className="truncate text-sm font-semibold text-[#F5F7FA]">
                                            {activeChat.name}
                                        </h2>
                                        {isDirect ? <BadgeCheck className="size-3.5 shrink-0 text-primary" /> : null}
                                    </div>
                                    <p className="truncate text-[11px] text-[#8B9099]">
                                        {isDirect
                                            ? `${activeChat.rate}/min · ${activeChat.online ? "Online" : "Replies in ~2h"}`
                                            : `${activeChat.membersCount} members · holder group`}
                                    </p>
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                                <Badge
                                    variant={canSend ? "outline" : "destructive"}
                                    className="hidden h-7 gap-1 rounded-lg px-2.5 text-[11px] sm:inline-flex"
                                >
                                    <Clock />
                                    {balance} min held
                                </Badge>

                                {isDirect && activeChat.username ? (
                                    <Link
                                        href={`/creator/${activeChat.username}`}
                                        aria-label="Book a call"
                                        className={buttonVariants({
                                            variant: "outline",
                                            size: "sm",
                                            className: "h-7 gap-1 px-2.5 text-[11px] text-primary",
                                        })}
                                    >
                                        <Calendar className="size-3.5" />
                                        <span className="hidden sm:inline">Book call</span>
                                    </Link>
                                ) : null}

                                <Tooltip>
                                    <TooltipTrigger
                                        render={
                                            <Button
                                                variant="outline"
                                                size="icon-sm"
                                                onClick={() => setIsInfoOpen((v) => !v)}
                                                aria-label="Toggle details"
                                                aria-pressed={isInfoOpen}
                                                className={cn(
                                                    "hidden xl:inline-flex",
                                                    isInfoOpen && "border-primary/40 text-primary",
                                                )}
                                            />
                                        }
                                    >
                                        <Info className="size-4" />
                                    </TooltipTrigger>
                                    <TooltipContent side="bottom">
                                        {isInfoOpen ? "Hide details" : "Show details"}
                                    </TooltipContent>
                                </Tooltip>
                            </div>
                        </header>

                        {/* Messages */}
                        <ScrollArea className="min-h-0 flex-1">
                            <div
                                role="log"
                                aria-live="polite"
                                className="flex flex-col px-3 py-4 sm:px-6 lg:px-8"
                            >
                                <Badge
                                    variant="outline"
                                    className="mx-auto mb-4 h-auto gap-2 bg-[#0D0D0F] px-3.5 py-1.5 text-[11px] font-normal whitespace-normal text-[#8B9099]"
                                >
                                    <ShieldCheck className="text-primary" />
                                    {isDirect
                                        ? `Each message costs ${DM_COST_MINUTES} min · settled via Solana escrow`
                                        : `Hold ${GROUP_MIN_HOLD}+ min to post in this group`}
                                </Badge>

                                <div className="my-2 flex items-center gap-3 text-[10px] font-medium uppercase tracking-wider text-[#555A63]">
                                    <Separator className="flex-1" />
                                    Today
                                    <Separator className="flex-1" />
                                </div>

                                {currentMessages.map((msg, i) => {
                                    const isMe = msg.sender === "me";
                                    const prev = currentMessages[i - 1];
                                    const next = currentMessages[i + 1];
                                    const startsGroup = !prev || prev.sender !== msg.sender || prev.author !== msg.author;
                                    const endsGroup = !next || next.sender !== msg.sender || next.author !== msg.author;

                                    return (
                                        <div
                                            key={msg.id}
                                            className={cn(
                                                "flex items-end gap-2",
                                                isMe ? "justify-end" : "justify-start",
                                                startsGroup ? "mt-3" : "mt-0.5",
                                            )}
                                        >
                                            {!isMe ? (
                                                <div className="w-7 shrink-0">
                                                    {endsGroup ? (
                                                        <ChatAvatar
                                                            src={isDirect ? activeChat.image : undefined}
                                                            name={isDirect ? activeChat.name : (msg.author ?? "?")}
                                                            className="size-7 rounded-lg after:rounded-lg"
                                                        />
                                                    ) : null}
                                                </div>
                                            ) : null}

                                            <div
                                                className={cn(
                                                    "flex max-w-[80%] flex-col sm:max-w-[70%] xl:max-w-[560px]",
                                                    isMe ? "items-end" : "items-start",
                                                )}
                                            >
                                                {!isMe && !isDirect && startsGroup && msg.author ? (
                                                    <span className="mb-1 ml-1 text-[11px] font-medium text-primary">
                                                        {msg.author}
                                                    </span>
                                                ) : null}
                                                <div
                                                    className={cn(
                                                        "rounded-2xl px-3.5 py-2 text-sm leading-relaxed wrap-break-word whitespace-pre-wrap",
                                                        isMe
                                                            ? "bg-primary text-primary-foreground"
                                                            : "border border-border bg-[#121316] text-[#F5F7FA]",
                                                        endsGroup && (isMe ? "rounded-br-md" : "rounded-bl-md"),
                                                    )}
                                                >
                                                    {msg.text}
                                                </div>
                                                {endsGroup ? (
                                                    <span className="mt-1 flex items-center gap-1 px-1 text-[10px] text-[#8B9099]">
                                                        {msg.time}
                                                        {isMe ? (
                                                            <>
                                                                {isDirect ? (
                                                                    <span className="text-[#555A63]">
                                                                        · −{DM_COST_MINUTES} min
                                                                    </span>
                                                                ) : null}
                                                                <CheckCheck className="size-3 text-primary" aria-label="Delivered" />
                                                            </>
                                                        ) : null}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={streamEndRef} />
                            </div>
                        </ScrollArea>

                        {/* Composer */}
                        <div className="shrink-0 border-t border-border bg-[#0D0D0F] p-2.5 sm:p-3">
                            {canSend ? (
                                <form onSubmit={handleSendMessage}>
                                    <div className="flex items-end gap-2 rounded-xl border border-border bg-[#121316] px-3 py-2 transition-colors focus-within:border-primary/40">
                                        <Tooltip>
                                            <TooltipTrigger
                                                render={
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon-xs"
                                                        aria-label="Attach file"
                                                        className="mb-0.5 text-[#8B9099] hover:text-[#F5F7FA]"
                                                    />
                                                }
                                            >
                                                <Paperclip className="size-4" />
                                            </TooltipTrigger>
                                            <TooltipContent>Attach file</TooltipContent>
                                        </Tooltip>
                                        <Textarea
                                            rows={1}
                                            value={inputText}
                                            onChange={(e) => setInputText(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                                                    e.preventDefault();
                                                    handleSendMessage();
                                                }
                                            }}
                                            aria-label={`Message ${activeChat.name}`}
                                            placeholder={`Message ${activeChat.name}...`}
                                            className="max-h-32 min-h-0 min-w-0 flex-1 resize-none rounded-none border-0 bg-transparent p-0 py-1 text-sm text-[#F5F7FA] shadow-none placeholder:text-[#8B9099] focus-visible:ring-0 md:text-sm dark:bg-transparent"
                                        />
                                        <Button
                                            type="submit"
                                            size="icon-sm"
                                            disabled={!inputText.trim()}
                                            aria-label="Send message"
                                            className="shrink-0 rounded-lg border-t-0"
                                        >
                                            <Send className="size-3.5" />
                                        </Button>
                                    </div>
                                </form>
                            ) : (
                                <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-[#121316] px-4 py-3 sm:flex-row">
                                    <div className="flex items-center gap-2.5 text-xs text-[#8B9099]">
                                        <Lock className="size-4 shrink-0 text-primary" />
                                        {isDirect
                                            ? `You need at least ${DM_COST_MINUTES} min of ${activeChat.name} to send a message.`
                                            : `Hold ${GROUP_MIN_HOLD} min to post in this group.`}
                                    </div>
                                    {activeChat.username ? (
                                        <Link
                                            href={`/creator/${activeChat.username}`}
                                            className={buttonVariants({ size: "sm", className: "shrink-0" })}
                                        >
                                            Buy minutes
                                        </Link>
                                    ) : null}
                                </div>
                            )}
                        </div>
                    </section>

                    {/* RIGHT: DETAILS (xl only) */}
                    {isInfoOpen ? (
                        <aside aria-label="Details" className="hidden min-h-0 flex-col border-l border-border xl:flex">
                            <div className="flex items-center justify-between border-b border-border px-4 py-3">
                                <h3 className="text-xs font-semibold text-[#F5F7FA]">Details</h3>
                                <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    onClick={() => setIsInfoOpen(false)}
                                    aria-label="Close details"
                                    className="text-[#8B9099] hover:text-[#F5F7FA]"
                                >
                                    <X className="size-4" />
                                </Button>
                            </div>

                            <ScrollArea className="min-h-0 flex-1">
                                <div className="flex min-h-full flex-col">
                                    <div className="flex flex-col items-center px-5 pt-6 text-center">
                                        <ChatAvatar
                                            src={activeChat.image}
                                            name={activeChat.name}
                                            className="size-20 rounded-2xl after:rounded-2xl"
                                        />
                                        <p className="mt-3 flex items-center gap-1 text-sm font-semibold text-[#F5F7FA]">
                                            {activeChat.name}
                                            {isDirect ? <BadgeCheck className="size-3.5 text-primary" /> : null}
                                        </p>
                                        <p className="text-xs text-[#8B9099]">
                                            {isDirect ? `@${activeChat.username}` : `${activeChat.membersCount} members`}
                                        </p>
                                        {creatorProfile?.description ? (
                                            <p className="mt-2 text-xs leading-relaxed text-[#8B9099]">
                                                {creatorProfile.description}
                                            </p>
                                        ) : null}
                                    </div>

                                    {isDirect && activeChat.rate ? (
                                        <div className="mx-4 mt-5 rounded-2xl border border-border bg-[#0D0D0F] p-4">
                                            <div className="flex items-end justify-between">
                                                <div>
                                                    <p className="text-[11px] text-[#8B9099]">Price</p>
                                                    <p className="text-lg font-bold text-[#F5F7FA]">
                                                        {activeChat.rate}
                                                        <span className="ml-1 text-[11px] font-normal text-[#8B9099]">/min</span>
                                                    </p>
                                                </div>
                                                <span
                                                    className={cn(
                                                        "text-xs font-semibold",
                                                        (activeChat.change ?? 0) >= 0 ? "text-[#22C55E]" : "text-[#EF4444]",
                                                    )}
                                                >
                                                    {formatChange(activeChat.change ?? 0)}
                                                </span>
                                            </div>
                                            <Sparkline
                                                seed={activeChat.username ?? activeChat.id}
                                                price={activeChat.rate}
                                                change={activeChat.change ?? 0}
                                                className="mt-3 h-12 w-full"
                                            />
                                        </div>
                                    ) : null}

                                    <dl className="mx-4 mt-4 text-xs">
                                        {[
                                            { label: "You hold", value: `${balance} min` },
                                            {
                                                label: isDirect ? "Message cost" : "Min. to post",
                                                value: `${isDirect ? DM_COST_MINUTES : GROUP_MIN_HOLD} min`,
                                            },
                                            {
                                                label: "Messages left",
                                                value: isDirect ? Math.floor(balance / DM_COST_MINUTES) : "Unlimited",
                                            },
                                        ].map((row, i) => (
                                            <div key={row.label}>
                                                {i > 0 ? <Separator /> : null}
                                                <div className="flex justify-between py-2.5">
                                                    <dt className="text-[#8B9099]">{row.label}</dt>
                                                    <dd className="font-semibold tabular-nums text-[#F5F7FA]">{row.value}</dd>
                                                </div>
                                            </div>
                                        ))}
                                    </dl>

                                    <div className="mt-auto space-y-2 p-4">
                                        {activeChat.username ? (
                                            <>
                                                <Link
                                                    href={`/creator/${activeChat.username}`}
                                                    className={buttonVariants({ className: "w-full" })}
                                                >
                                                    Buy more minutes
                                                </Link>
                                                <Link
                                                    href={`/creator/${activeChat.username}`}
                                                    className={buttonVariants({ variant: "outline", className: "w-full" })}
                                                >
                                                    View profile
                                                </Link>
                                            </>
                                        ) : (
                                            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#8B9099]">
                                                <MessageSquare className="size-3.5" />
                                                Holder-only community chat
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </ScrollArea>
                        </aside>
                    ) : null}
                </div>
            </main>
        </TooltipProvider>
    );
}
