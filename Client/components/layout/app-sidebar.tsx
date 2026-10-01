"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    CircleDollarSign,
    Compass,
    Home,
    LogOut,
    MessageSquare,
    Settings,
    UserRound,
    type LucideIcon,
} from "lucide-react";
import { useLogout, usePrivy } from "@privy-io/react-auth";
import { ApiError } from "@/api";
import { useCurrentUser } from "@/hooks/users/use-current-user";

type NavItem = {
    href: string;
    label: string;
    icon: LucideIcon;
    isActive: (pathname: string) => boolean;
};

// Single source of truth for authenticated navigation (desktop rail + mobile drawer).
// Creator profiles are part of discovery, so they keep Home active.
export const appNavItems: NavItem[] = [
    {
        href: "/home",
        label: "Home",
        icon: Home,
        isActive: (pathname) =>
            pathname === "/home" || pathname.startsWith("/creator/"),
    },
    {
        href: "/explore",
        label: "Explore",
        icon: Compass,
        isActive: (pathname) => pathname === "/explore",
    },
    {
        href: "/chat",
        label: "Chats",
        icon: MessageSquare,
        isActive: (pathname) => pathname.startsWith("/chat"),
    },
    {
        href: "/earnings",
        label: "Earnings",
        icon: CircleDollarSign,
        isActive: (pathname) => pathname === "/earnings",
    },
    {
        href: "/settings",
        label: "Settings",
        icon: Settings,
        isActive: (pathname) => pathname === "/settings",
    },
];

function useAuthAction() {
    const router = useRouter();
    const { ready, authenticated, login } = usePrivy();
    const { logout } = useLogout();
    const isSignedIn = ready && authenticated;

    const run = async () => {
        if (isSignedIn) {
            await logout();
            router.replace("/");
        } else {
            login();
        }
    };

    return { isSignedIn, run };
}

export function AppSidebar({ className = "" }: { className?: string }) {
    const pathname = usePathname();
    const authAction = useAuthAction();
    const currentUserQuery = useCurrentUser();
    const username = currentUserQuery.data?.user?.username;
    const profileMissing =
        currentUserQuery.error instanceof ApiError &&
        currentUserQuery.error.status === 404;
    const profileHref = profileMissing ? "/complete-profile" : "/profile";
    const profileActive = pathname === "/profile";

    return (
        <aside
            className={`fixed inset-y-0 left-0 z-40 hidden w-[72px] border-r border-sidebar-border bg-sidebar lg:flex lg:flex-col lg:items-center ${className}`}
        >
            <Link
                href="/home"
                className="flex h-16 w-full items-center justify-center border-b border-sidebar-border"
                title="WORTH"
            >
                <Image
                    src="/brand/logo.png"
                    alt="Worth"
                    width={40}
                    height={40}
                    className="size-10 rounded-xl"
                />
            </Link>

            <nav className="flex w-full flex-1 flex-col items-center gap-1.5 overflow-y-auto px-1.5 py-4">
                {appNavItems.map((item) => {
                    const Icon = item.icon;
                    const active = item.isActive(pathname);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            className={`flex w-full flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-medium transition-colors ${
                                active
                                    ? "bg-primary/10 text-primary"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            }`}
                        >
                            <Icon className="size-[18px]" />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            <div className="flex w-full flex-col items-center gap-1.5 border-t border-sidebar-border px-1.5 py-3">
                {authAction.isSignedIn ? (
                    <Link
                        href={profileHref}
                        aria-current={profileActive ? "page" : undefined}
                        title={username ? `@${username}` : "Profile"}
                        className={`flex w-full flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-medium transition-colors ${
                            profileActive
                                ? "bg-primary/10 text-primary"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                    >
                        {username ? (
                            <span className="flex size-[22px] items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                                {username.charAt(0).toUpperCase()}
                            </span>
                        ) : (
                            <UserRound className="size-[18px]" />
                        )}
                        Profile
                    </Link>
                ) : null}
                <button
                    type="button"
                    onClick={authAction.run}
                    className="flex w-full flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                    <LogOut className="size-[18px]" />
                    {authAction.isSignedIn ? "Logout" : "Login"}
                </button>
            </div>
        </aside>
    );
}

// Phone/tablet bottom tab bar (the desktop rail is hidden below lg). Its height
// is exposed as --shell-footer-height by AppShell so pages can reserve space.
export function MobileTabBar() {
    const pathname = usePathname();

    return (
        <nav
            aria-label="Primary"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
        >
            <ul className="mx-auto flex h-16 max-w-md items-stretch justify-around px-2">
                {appNavItems.map((item) => {
                    const Icon = item.icon;
                    const active = item.isActive(pathname);
                    return (
                        <li key={item.href} className="flex flex-1">
                            <Link
                                href={item.href}
                                aria-current={active ? "page" : undefined}
                                className={`flex flex-1 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                <span
                                    className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                                        active ? "bg-primary/10" : ""
                                    }`}
                                >
                                    <Icon className="size-[18px]" />
                                </span>
                                {item.label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
