"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";

import { categories } from "@/components/explore/category-nav";
import { CreatorCard } from "@/components/explore/creator-card";
import { PageSpinner } from "@/components/layout/page-spinner";
import { creators, type Creator } from "@/data/creators";

function matchesCategory(creator: Creator, category: string): boolean {
    const cat = creator.category ?? "";
    switch (category) {
        case "all":
            return true;
        case "top":
            return creator.rating >= 4.95 || creator.change >= 10;
        case "founders":
            return (
                cat.includes("Engineering") ||
                cat.includes("Investing") ||
                creator.name.includes("Satoru") ||
                creator.name.includes("Marcus")
            );
        case "influencers":
            return cat.includes("Marketing") || cat.includes("Music") || cat.includes("Design");
        case "investors":
            return cat.includes("Investing") || creator.name.includes("Marcus");
        case "ui-ux":
            return cat.includes("Design") || creator.name.includes("Elena");
        case "athletes":
            return cat.includes("Athletics");
        case "solana":
            return (
                cat.includes("Solana") ||
                creator.name.includes("Kenji") ||
                creator.description.toLowerCase().includes("solana")
            );
        case "musicians":
            return cat.includes("Music") || creator.name.includes("Aria");
        case "media-marketing":
            return cat.includes("Marketing") || creator.name.includes("Chloe");
        default:
            return true;
    }
}

export default function ExplorePage() {
    const router = useRouter();
    const { ready, authenticated } = usePrivy();
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("all");

    useEffect(() => {
        if (ready && !authenticated) {
            router.replace("/");
        }
    }, [authenticated, ready, router]);

    const filteredCreators = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return creators.filter((creator) => {
            const matchesSearch =
                query === "" ||
                creator.name.toLowerCase().includes(query) ||
                creator.username.toLowerCase().includes(query) ||
                creator.description.toLowerCase().includes(query) ||
                (creator.category?.toLowerCase().includes(query) ?? false);
            return matchesSearch && matchesCategory(creator, selectedCategory);
        });
    }, [searchQuery, selectedCategory]);

    const clearFilters = () => {
        setSearchQuery("");
        setSelectedCategory("all");
    };

    if (ready && !authenticated) {
        return <PageSpinner label="Redirecting" />;
    }

    return (
        <main>
            <div className="mx-auto max-w-[1600px] px-4 pb-6 sm:px-6 sm:pb-8 lg:px-10">
                <section>
                    <div className="sticky top-(--shell-header-height) z-20 -mx-4 space-y-3 border-b border-border bg-background/90 px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <h2 className="text-lg font-semibold tracking-tight text-[#F5F7FA]">
                                Explore
                            </h2>

                            <div className="relative min-w-0 sm:w-[280px] lg:w-[320px]">
                                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8B9099]" />
                                <input
                                    type="text"
                                    placeholder="Search creators..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="h-10 w-full rounded-xl border border-border bg-[#0D0D0F] pl-10 pr-9 text-xs text-[#F5F7FA] placeholder-[#8B9099] outline-none transition-colors focus:border-primary/40 focus:ring-1 focus:ring-primary/30"
                                />
                                {searchQuery ? (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery("")}
                                        aria-label="Clear search"
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B9099] hover:text-[#F5F7FA]"
                                    >
                                        <X className="size-3.5" />
                                    </button>
                                ) : null}
                            </div>
                        </div>

                        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10 [&::-webkit-scrollbar]:hidden">
                            {categories.map((category) => {
                                const isActive = selectedCategory === category.id;
                                return (
                                    <button
                                        key={category.id}
                                        type="button"
                                        onClick={() => setSelectedCategory(category.id)}
                                        className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                            isActive
                                                ? "border-primary/50 bg-primary/10 text-primary"
                                                : "border-border text-[#8B9099] hover:border-primary/30 hover:text-[#F5F7FA]"
                                        }`}
                                    >
                                        {category.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {filteredCreators.length > 0 ? (
                        // Phones: horizontal snap-scroll row. sm and up: regular responsive grid.
                        <div className="-mx-4 mt-6 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:snap-start sm:mx-0 sm:grid sm:snap-none sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] lg:gap-4.5">
                            {filteredCreators.map((creator) => (
                                <CreatorCard
                                    key={`all-${creator.username}`}
                                    {...creator}
                                    className="w-[260px] shrink-0 sm:w-full"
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
                                Nothing matches your current search or category. Try a different
                                term or clear the filters.
                            </p>
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="mt-4 rounded-xl border border-border px-4 py-2 text-xs font-medium text-[#F5F7FA] transition-colors hover:border-primary/40"
                            >
                                Clear filters
                            </button>
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
