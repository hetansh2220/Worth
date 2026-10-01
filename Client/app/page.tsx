"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Flame, ChevronRight } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { useCurrentUser } from "@/hooks/users/use-current-user";
import { ApiError } from "@/api";

import { Button } from "@/components/ui/button";
import { HeroCreatorTile } from "@/components/explore/hero-creator-tile";
import { Navbar } from "@/components/layout/navbar";
import { PageSpinner } from "@/components/layout/page-spinner";
import { CategoryNav } from "@/components/explore/category-nav";
import { CreatorCard } from "@/components/explore/creator-card";
import { creatorImages, creators as topCreators } from "@/data/creators";

const heroTiles = [
    {
        image: creatorImages[0],
        className: "hidden -translate-y-[22%] -rotate-3 sm:block",
    },
    { image: creatorImages[1], className: "-translate-y-[14%] -rotate-2" },
    { image: creatorImages[2], className: "-translate-y-[7%] -rotate-1" },
    { image: creatorImages[3], className: "translate-y-0" },
    { image: creatorImages[4], className: "-translate-y-[7%] rotate-1" },
    { image: creatorImages[5], className: "-translate-y-[14%] rotate-2" },
    {
        image: creatorImages[6],
        className: "hidden -translate-y-[22%] rotate-3 sm:block",
    },
];

export default function LandingPage() {
    const router = useRouter();
    const { ready, authenticated, login } = usePrivy();
    const currentUserQuery = useCurrentUser();
    const profileMissing =
        currentUserQuery.error instanceof ApiError &&
        currentUserQuery.error.status === 404;

    const handleExploreClick = () => {
        if (ready && authenticated) {
            router.push("/home");
        } else {
            login();
        }
    };

    const handleGetPaidClick = () => {
        if (ready && authenticated) {
            if (profileMissing) {
                router.push("/complete-profile");
            } else {
                router.push("/home");
            }
        } else {
            login();
        }
    };

    // Signed in: show the app loader while ProfileRedirectGuard sends the user
    // to /complete-profile (no profile yet) or /home. The landing page is for
    // signed-out visitors only.
    if (ready && authenticated) {
        return <PageSpinner label="Signing you in" />;
    }

    return (
        <main className="min-h-screen overflow-x-hidden bg-background text-[#F5F7FA]">
            <Navbar />

            <section className="relative overflow-hidden border-b border-border bg-background lg:min-h-[calc(100svh-72px)]">
                <div
                    className="pointer-events-none absolute inset-0 opacity-30"
                    style={{
                        backgroundImage:
                            "linear-gradient(#24262B 1px, transparent 1px), linear-gradient(90deg, #24262B 1px, transparent 1px)",
                        backgroundSize: "64px 64px",
                        maskImage:
                            "linear-gradient(to bottom, black, transparent)",
                    }}
                />

                <div className="relative z-20 mx-auto flex max-w-[1400px] flex-col items-center px-5 pb-0 pt-10 text-center sm:px-8 sm:pb-[calc(14vw+4rem)] sm:pt-14 lg:min-h-[calc(100svh-72px)] lg:pb-[300px] lg:pt-16 xl:pb-[320px]">
                    {ready && authenticated && currentUserQuery.data?.user ? (
                        <Link
                            href="/home"
                            className="group mb-4 flex items-center gap-2.5 rounded-full border border-border bg-card/80 px-4 py-1.5 backdrop-blur-md transition-all hover:border-primary/40 hover:bg-card"
                        >
                            <div className="flex size-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                                {currentUserQuery.data.user.username?.charAt(0).toUpperCase() ?? "U"}
                            </div>
                            <div className="text-left">
                                <p className="text-xs font-semibold text-foreground">
                                    Welcome back, @{currentUserQuery.data.user.username}
                                </p>
                            </div>
                            <ChevronRight className="ml-0.5 size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                        </Link>
                    ) : null}

                    {ready && authenticated && profileMissing ? (
                        <Link
                            href="/complete-profile"
                            className="group mb-4 flex items-center gap-2.5 rounded-full border border-primary/30 bg-card/80 px-4 py-1.5 backdrop-blur-md transition-all hover:border-primary/60 hover:bg-card"
                        >
                            <div className="flex size-6 items-center justify-center rounded-full bg-primary/20 text-[11px] font-bold text-primary">
                                +
                            </div>
                            <div className="text-left">
                                <p className="text-xs font-semibold text-foreground">
                                    Complete your profile
                                </p>
                            </div>
                            <ChevronRight className="ml-0.5 size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                        </Link>
                    ) : null}

                    <h1 className="max-w-3xl text-[2.5rem] font-semibold leading-[1.02] tracking-tight text-foreground sm:text-6xl md:text-7xl lg:text-8xl sm:leading-[0.96] sm:tracking-normal">
                        What&apos;s your
                        <br />
                        <span className="text-primary">time worth?</span>
                    </h1>

                    <p className="mt-4 max-w-xs text-sm leading-5 text-muted-foreground sm:mt-7 sm:max-w-md sm:text-base sm:leading-6">
                        Discover people, access their time, and value your own.
                    </p>

                    <div className="mt-6 flex w-full max-w-xs flex-col items-center gap-2.5 sm:mt-8 sm:w-auto sm:max-w-none sm:flex-row sm:gap-3 lg:mt-10">
                        <Button
                            size="lg"
                            onClick={handleExploreClick}
                            className="w-full sm:w-auto"
                        >
                            Explore creators
                            <ArrowUpRight className="ml-2 size-4" />
                        </Button>

                        <Button
                            onClick={handleGetPaidClick}
                            variant="outline"
                            size="lg"
                            className="w-full cursor-pointer border-[#2A2D33] border-t-3 border-t-[#34383F] bg-[#101014] text-sm font-semibold text-[#F5F7FA] hover:border-primary/40 hover:bg-[#17171C] hover:text-[#F5F7FA] sm:w-auto sm:text-lg"
                        >
                            Get paid for your time
                        </Button>
                    </div>
                </div>

                <div className="pointer-events-none relative z-10 mt-8 pb-5 px-2 sm:absolute sm:inset-x-0 sm:bottom-10 sm:mt-0 sm:pb-0 sm:px-3 lg:bottom-8 xl:bottom-10">
                    <div className="mx-auto grid max-w-[1940px] grid-cols-5 items-end gap-2 px-2 sm:grid-cols-7 sm:gap-3 sm:px-3 lg:gap-4">
                        {heroTiles.map((tile, index) => (
                            <HeroCreatorTile
                                key={index}
                                image={tile.image}
                                className={tile.className}
                            />
                        ))}
                    </div>
                </div>
            </section>

            <CategoryNav showScrollButton={false} />

            <section className="w-full bg-background py-6 sm:py-10">
                <div className="w-full px-3 sm:px-5 lg:px-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3.5">
                            <div className="flex size-10 items-center justify-center rounded-2xl border border-border/50 bg-card shadow-sm sm:size-11">
                                <Flame className="size-5 text-primary" />
                            </div>

                            <div>
                                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                                    Top Creators
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Featured Creators
                                </p>
                            </div>
                        </div>

                        <Link href="/home">
                            <button
                                type="button"
                                className="group flex items-center gap-1.5 rounded-xl border border-border/50 bg-card px-4 py-2 text-xs font-medium text-foreground transition-all hover:border-primary/40 hover:bg-muted/40"
                            >
                                <span>See all</span>
                                <ChevronRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                            </button>
                        </Link>
                    </div>

                    <div className="mt-5 flex items-stretch gap-3.5 overflow-x-auto pb-6 pt-1 sm:mt-6 sm:gap-5 scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                        {topCreators.map((creator, index) => (
                            <CreatorCard key={index} {...creator} />
                        ))}
                    </div>
                </div>
            </section>
        </main>
    );
}
