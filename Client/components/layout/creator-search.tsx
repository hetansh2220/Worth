"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { BadgeCheck, Search } from "lucide-react";
import { formatChange } from "@/components/home/utils";
import { creators, type Creator } from "@/data/creators";

const ALL_TAB = "All";

const tabs = [
    ALL_TAB,
    ...Array.from(new Set(creators.map((c) => c.category).filter(Boolean))),
] as string[];

function matchesQuery(creator: Creator, query: string) {
    if (!query) return true;
    return (
        creator.name.toLowerCase().includes(query) ||
        creator.username.toLowerCase().includes(query) ||
        (creator.category?.toLowerCase().includes(query) ?? false)
    );
}

// Header trigger + Ctrl/⌘K command-palette style creator search.
export function CreatorSearch() {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setIsOpen((prev) => !prev);
            }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, []);

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                aria-label="Search creators"
                className="flex size-9 items-center justify-center gap-2 rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground sm:w-full sm:max-w-md sm:justify-start sm:px-3"
            >
                <Search className="size-4 shrink-0" />
                <span className="hidden flex-1 text-left text-xs sm:inline">Search creators…</span>
                <kbd className="hidden rounded-md border border-border bg-[#151518] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[#8B9099] sm:inline">
                    Ctrl K
                </kbd>
            </button>

            {/* Portal: the sticky header's backdrop-blur would otherwise trap position:fixed. */}
            {isOpen
                ? createPortal(<SearchDialog onClose={() => setIsOpen(false)} />, document.body)
                : null}
        </>
    );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
    const router = useRouter();
    const [query, setQuery] = useState("");
    const [activeTab, setActiveTab] = useState(ALL_TAB);
    const [activeIndex, setActiveIndex] = useState(0);
    const listRef = useRef<HTMLUListElement>(null);

    const results = useMemo(() => {
        const q = query.trim().toLowerCase().replace(/^@/, "");
        return creators.filter(
            (c) => (activeTab === ALL_TAB || c.category === activeTab) && matchesQuery(c, q),
        );
    }, [query, activeTab]);

    // Lock page scroll while the dialog is open.
    useEffect(() => {
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = previous;
        };
    }, []);

    // Keep the highlighted row in view when moving with the arrow keys.
    useEffect(() => {
        listRef.current
            ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
            ?.scrollIntoView({ block: "nearest" });
    }, [activeIndex]);

    const openCreator = (creator: Creator) => {
        onClose();
        router.push(`/creator/${creator.username.replace(/^@/, "")}`);
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Escape") {
            e.preventDefault();
            onClose();
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((i) => Math.min(i + 1, results.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((i) => Math.max(i - 1, 0));
        } else if (e.key === "Enter" && results[activeIndex]) {
            e.preventDefault();
            openCreator(results[activeIndex]);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[10vh] backdrop-blur-sm animate-in fade-in duration-150"
            onPointerDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
            onKeyDown={onKeyDown}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Search creators"
                className="flex max-h-[75vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-[#0D0D0F] shadow-2xl animate-in zoom-in-95 duration-150"
            >
                <div className="flex items-center gap-3 border-b border-border px-4">
                    <Search className="size-4 shrink-0 text-[#8B9099]" />
                    <input
                        autoFocus
                        type="text"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setActiveIndex(0);
                        }}
                        placeholder="Search creators by name, @username or category"
                        className="h-14 min-w-0 flex-1 bg-transparent text-sm text-[#F5F7FA] placeholder-[#8B9099] outline-none"
                    />
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md border border-border bg-[#151518] px-1.5 py-0.5 text-[10px] font-medium text-[#8B9099] hover:text-[#F5F7FA]"
                    >
                        ESC
                    </button>
                </div>

                <div className="flex gap-1.5 overflow-x-auto border-b border-border px-4 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {tabs.map((tab) => (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => {
                                setActiveTab(tab);
                                setActiveIndex(0);
                            }}
                            className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                                activeTab === tab
                                    ? "bg-[#24262B] text-[#F5F7FA]"
                                    : "text-[#8B9099] hover:text-[#F5F7FA]"
                            }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {results.length > 0 ? (
                    <ul ref={listRef} className="overflow-y-auto py-1.5">
                        {results.map((creator, index) => {
                            const isActive = index === activeIndex;
                            const isPositive = creator.change >= 0;
                            const cleanUsername = creator.username.replace(/^@/, "");
                            return (
                                <li
                                    key={creator.username}
                                    data-index={index}
                                    onPointerMove={() => setActiveIndex(index)}
                                    onClick={() => openCreator(creator)}
                                    className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 ${
                                        isActive ? "bg-[#151518]" : ""
                                    }`}
                                >
                                    <img
                                        src={creator.image}
                                        alt=""
                                        className="size-10 shrink-0 rounded-full object-cover"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1">
                                            <p className="truncate text-sm font-semibold text-[#F5F7FA]">
                                                {creator.name}
                                            </p>
                                            <BadgeCheck className="size-3.5 shrink-0 text-primary" />
                                        </div>
                                        <p className="truncate text-xs text-[#8B9099]">
                                            @{cleanUsername}
                                            {creator.category ? (
                                                <span className="hidden sm:inline"> · {creator.category}</span>
                                            ) : null}
                                        </p>
                                    </div>

                                    <div className="hidden shrink-0 text-right sm:block">
                                        <p className="text-sm font-semibold tabular-nums text-[#F5F7FA]">
                                            {creator.price}
                                            <span className="ml-0.5 text-[11px] font-normal text-[#8B9099]">/min</span>
                                        </p>
                                        <p
                                            className={`text-[11px] font-medium tabular-nums ${
                                                isPositive ? "text-[#22C55E]" : "text-[#EF4444]"
                                            }`}
                                        >
                                            {formatChange(creator.change)}
                                        </p>
                                    </div>

                                    <span className="shrink-0 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground">
                                        View
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <div className="flex flex-col items-center px-4 py-12 text-center">
                        <Search className="size-5 text-[#555A63]" />
                        <p className="mt-3 text-sm font-medium text-[#F5F7FA]">No creators found</p>
                        <p className="mt-1 text-xs text-[#8B9099]">Try a different name or category.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
