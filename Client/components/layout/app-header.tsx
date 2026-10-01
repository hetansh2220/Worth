"use client";

import Link from "next/link";
import { Menu, UserRound } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { Button } from "@/components/ui/button";
import { CreatorSearch } from "@/components/layout/creator-search";
import { useCurrentUser } from "@/hooks/users/use-current-user";
import { ApiError } from "@/api";

export function AppHeader({
    title,
    subtitle,
    onMenuClick,
}: {
    title: string;
    subtitle?: string;
    onMenuClick?: () => void;
}) {
    const { ready, authenticated, login } = usePrivy();
    const currentUserQuery = useCurrentUser();
    const profileMissing =
        currentUserQuery.error instanceof ApiError &&
        currentUserQuery.error.status === 404;

    return (
        <header className="sticky top-0 z-30 flex h-[64px] items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-xl sm:px-5 lg:px-8">
            <div className="flex min-w-0 shrink-0 items-center gap-3 sm:w-40">
                <button
                    type="button"
                    onClick={onMenuClick}
                    aria-label="Open navigation"
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground lg:hidden"
                >
                    <Menu className="size-4" />
                </button>

                <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{title}</p>
                    {subtitle ? (
                        <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
                    ) : null}
                </div>
            </div>

            <div className="flex min-w-0 flex-1 justify-end sm:justify-center">
                {ready && authenticated ? <CreatorSearch /> : null}
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2.5 sm:w-40">
                <Link
                    href={
                        ready && authenticated
                            ? profileMissing
                                ? "/complete-profile"
                                : "/profile"
                            : "/"
                    }
                    className="flex size-9 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground transition-colors hover:border-primary/40"
                    title="Profile"
                    aria-label="Profile"
                >
                    <UserRound className="size-4" />
                </Link>

                {ready && !authenticated ? (
                    <Button
                        size="sm"
                        onClick={() => login()}
                    >
                        Login
                    </Button>
                ) : null}
            </div>
        </header>
    );
}
