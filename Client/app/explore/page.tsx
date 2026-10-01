"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";

import { CreatorCard } from "@/components/explore/creator-card";
import { PageSpinner } from "@/components/layout/page-spinner";
import { creators } from "@/data/creators";

export default function ExplorePage() {
    const router = useRouter();
    const { ready, authenticated } = usePrivy();
    const [searchQuery, setSearchQuery] = useState("");
    const searchInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (ready && !authenticated) {
            router.replace("/");
        }
    }, [authenticated, ready, router]);

    // "/" or Ctrl/Cmd+K jumps to the search bar from anywhere on the page.
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            const typing =
                target?.tagName === "INPUT" ||
                target?.tagName === "TEXTAREA" ||
                target?.isContentEditable;
            if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
                e.preventDefault();
                searchInputRef.current?.focus();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    const filteredCreators = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return creators.filter((creator) => {
            return (
                query === "" ||
                creator.name.toLowerCase().includes(query) ||
                creator.username.toLowerCase().includes(query) ||
                creator.description.toLowerCase().includes(query) ||
                (creator.category?.toLowerCase().includes(query) ?? false)
            );
        });
    }, [searchQuery]);

    if (ready && !authenticated) {
        return <PageSpinner label="Redirecting" />;
    }

    return (
        <main>
            <div className="mx-auto max-w-[1800px] px-4 pb-6 sm:px-6 sm:pb-8 lg:px-6">
                <section>
                    <div className="sticky top-(--shell-header-height) z-20 -mx-4 border-b border-border bg-background/90 px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-6 lg:px-6">
                        <div className="group relative mx-auto w-full max-w-xl">
                            {/* Soft brand glow that lights up while the field is focused. */}
                            <div className="pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-r from-primary/0 via-primary/40 to-primary/0 opacity-0 blur-sm transition-opacity duration-300 group-focus-within:opacity-100" />
                            <div className="relative flex h-12 items-center gap-3 rounded-2xl border border-border bg-[#0D0D0F] px-4 shadow-[0_8px_30px_rgba(0,0,0,0.35)] transition-colors group-focus-within:border-primary/50 group-hover:border-primary/30">
                                <Search className="size-[18px] shrink-0 text-[#8B9099] transition-colors group-focus-within:text-primary" />
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    placeholder="Search creators, categories, skills..."
                                    aria-label="Search creators"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Escape") {
                                            setSearchQuery("");
                                            e.currentTarget.blur();
                                        }
                                    }}
                                    className="h-full min-w-0 flex-1 bg-transparent text-sm text-[#F5F7FA] placeholder-[#8B9099] outline-none"
                                />
                                {searchQuery ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchQuery("");
                                            searchInputRef.current?.focus();
                                        }}
                                        aria-label="Clear search"
                                        className="flex size-6 shrink-0 items-center justify-center rounded-md text-[#8B9099] transition-colors hover:bg-[#24262B] hover:text-[#F5F7FA]"
                                    >
                                        <X className="size-3.5" />
                                    </button>
                                ) : (
                                    <kbd className="hidden shrink-0 items-center gap-0.5 rounded-md border border-border bg-[#151518] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[#8B9099] sm:flex">
                                        Ctrl K
                                    </kbd>
                                )}
                            </div>
                        </div>
                    </div>

                    {filteredCreators.length > 0 ? (
                        // Phones: horizontal snap-scroll row. sm and up: full-width grid stepping
                        // from 2 to 5 columns, so desktop shows five wide, short cards per row.
                        <div className="-mx-4 mt-6 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:snap-start sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5">
                            {filteredCreators.map((creator) => (
                                <CreatorCard
                                    key={`all-${creator.username}`}
                                    {...creator}
                                    size="compact"
                                    imageAspect="aspect-[2/1] sm:aspect-[15/10]"
                                    className="w-[220px] shrink-0 sm:w-full"
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="mt-6 flex min-h-[300px] flex-col items-center justify-center rounded-3xl border border-dashed border-border p-8 text-center">
                            <div className="flex size-14 items-center justify-center rounded-2xl border border-border bg-[#151518] text-[#8B9099]">
                                <Search className="size-6" />
                            </div>
                            <h3 className="mt-4 text-base font-semibold text-[#F5F7FA]">
                                No creators found
                            </h3>
                            <p className="mt-1.5 max-w-sm text-xs text-[#8B9099]">
                                Nothing matches &ldquo;{searchQuery.trim()}&rdquo;. Try a different
                                name or skill.
                            </p>
                            <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                className="mt-4 rounded-xl border border-border px-4 py-2 text-xs font-medium text-[#F5F7FA] transition-colors hover:border-primary/40"
                            >
                                Clear search
                            </button>
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
