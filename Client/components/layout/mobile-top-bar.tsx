"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, UserRound } from "lucide-react";
import { useLogout, usePrivy } from "@privy-io/react-auth";

import { ApiError } from "@/api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCurrentUser } from "@/hooks/users/use-current-user";

// Phone/tablet top bar (the desktop sidebar covers this from lg up). Its height
// is exposed as --shell-header-height by AppShell so sticky page parts sit below it.
export function MobileTopBar() {
    const router = useRouter();
    const { ready, authenticated, login } = usePrivy();
    const { logout } = useLogout();
    const currentUserQuery = useCurrentUser();

    const user = currentUserQuery.data?.user;
    const username = user?.username;
    const profileMissing =
        currentUserQuery.error instanceof ApiError && currentUserQuery.error.status === 404;
    const initial = (username ?? "U").charAt(0).toUpperCase();

    return (
        <header className="sticky top-0 z-40 flex h-(--shell-header-height) items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur-xl sm:px-6 lg:hidden">
            <Link href="/home" aria-label="WORTH home" className="flex items-center gap-2">
                <Image
                    src="/brand/logo.png"
                    alt="Worth"
                    width={32}
                    height={32}
                    priority
                    className="size-8 rounded-lg"
                />
                <span className="text-sm font-semibold tracking-tight text-foreground">WORTH</span>
            </Link>

            {!ready ? (
                <div className="size-9 rounded-full bg-[#151518]" />
            ) : !authenticated ? (
                <Button size="sm" onClick={() => login()}>
                    Login
                </Button>
            ) : (
                <DropdownMenu>
                    <DropdownMenuTrigger
                        aria-label="Account menu"
                        className="rounded-full outline-none ring-offset-2 ring-offset-background transition-shadow focus-visible:ring-2 focus-visible:ring-primary/60 data-popup-open:ring-2 data-popup-open:ring-primary/50"
                    >
                        <Avatar className="size-9 border border-border">
                            <AvatarImage src={user?.avatar || undefined} alt={username ?? "Profile"} className="object-cover" />
                            <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
                                {initial}
                            </AvatarFallback>
                        </Avatar>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent
                        align="end"
                        sideOffset={8}
                        className="w-60 rounded-2xl border border-border bg-[#0D0D0F] p-1.5 shadow-2xl ring-0"
                    >
                        <div className="flex items-center gap-3 px-2.5 py-2.5">
                            <Avatar className="size-10 border border-border">
                                <AvatarImage src={user?.avatar || undefined} alt="" className="object-cover" />
                                <AvatarFallback className="bg-primary text-sm font-bold text-primary-foreground">
                                    {initial}
                                </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#F5F7FA]">
                                    {username ?? "Your account"}
                                </p>
                                <p className="truncate text-xs text-[#8B9099]">
                                    {username ? `@${username}` : "Finish setting up your profile"}
                                </p>
                            </div>
                        </div>

                        <DropdownMenuSeparator className="mx-1 bg-border" />

                        <DropdownMenuItem
                            onClick={() => router.push(profileMissing ? "/complete-profile" : "/profile")}
                            className="cursor-pointer gap-2.5 rounded-xl px-2.5 py-2.5 text-sm text-[#F5F7FA] focus:bg-[#1C1D21] [&_svg]:text-[#8B9099]"
                        >
                            <UserRound className="size-4" />
                            {profileMissing ? "Complete profile" : "Profile"}
                        </DropdownMenuItem>

                        <DropdownMenuSeparator className="mx-1 bg-border" />

                        <DropdownMenuItem
                            variant="destructive"
                            onClick={async () => {
                                await logout();
                                router.replace("/");
                            }}
                            className="cursor-pointer gap-2.5 rounded-xl px-2.5 py-2.5 text-sm"
                        >
                            <LogOut className="size-4" />
                            Logout
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </header>
    );
}
