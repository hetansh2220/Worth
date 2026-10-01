"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLogout, usePrivy } from "@privy-io/react-auth";

import { Settings } from "lucide-react";
import { ApiError } from "@/api";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/users/use-current-user";

export function Navbar() {
    const router = useRouter();
    const { ready, authenticated, login } = usePrivy();
    const { logout } = useLogout();
    const currentUserQuery = useCurrentUser();
    const currentUserError = currentUserQuery.error;
    const profileMissing =
        currentUserError instanceof ApiError && currentUserError.status === 404;

    return (
        <nav className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-md">
            <div className="mx-auto flex h-[72px] max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-8">
                <div className="flex items-center gap-8">
                    <Link href="/" className="flex items-center">
                        <Image
                            src="/brand/logo.png"
                            alt="Worth"
                            width={84}
                            height={84}
                            priority
                            className="size-12 rounded-lg sm:size-14"
                        />
                    </Link>
                </div>

                <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                    {ready && authenticated && currentUserQuery.data?.user ? (
                        <>
                            <Link
                                href="/profile"
                                className="flex items-center gap-2.5 rounded-xl border border-border bg-[#121316] px-3.5 py-1.5 transition-all hover:border-primary/40 hover:bg-muted"
                            >
                                <div className="flex size-7 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                                    {currentUserQuery.data.user.username?.charAt(0).toUpperCase() ?? "U"}
                                </div>
                                <span className="hidden text-xs font-medium text-foreground sm:block">
                                    @{currentUserQuery.data.user.username}
                                </span>
                            </Link>

                            <Link
                                href="/settings"
                                className="flex size-9 items-center justify-center rounded-xl border border-border bg-[#121316] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                                title="Settings"
                            >
                                <Settings className="size-4" />
                            </Link>
                        </>
                    ) : null}

                    {ready && authenticated && profileMissing ? (
                        <Link
                            href="/complete-profile"
                            className={buttonVariants({
                                variant: "outline",
                                className: "px-3.5 sm:px-6",
                            })}
                        >
                            Complete profile
                        </Link>
                    ) : null}

                    <Button
                        className="px-4 sm:px-6"
                        onClick={async () => {
                            if (!ready) {
                                return;
                            }

                            if (authenticated) {
                                await logout();
                                router.replace("/");
                                return;
                            }

                            login();
                        }}
                    >
                        {ready && authenticated ? "Logout" : "Login"}
                    </Button>
                </div>
            </div>
        </nav>
    );
}
