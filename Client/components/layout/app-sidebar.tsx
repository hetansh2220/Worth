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
    X,
    type LucideIcon,
} from "lucide-react";
import { useLogout, usePrivy } from "@privy-io/react-auth";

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

function useAuthAction(onDone?: () => void) {
    const router = useRouter();
    const { ready, authenticated, login } = usePrivy();
    const { logout } = useLogout();
    const isSignedIn = ready && authenticated;

    const run = async () => {
        onDone?.();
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

            <div className="flex w-full flex-col items-center border-t border-sidebar-border px-1.5 py-3">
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

export function MobileNavDrawer({
    isOpen,
    onClose,
}: {
    isOpen: boolean;
    onClose: () => void;
}) {
    const pathname = usePathname();
    const authAction = useAuthAction(onClose);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
                className="fixed inset-0 bg-background/80 backdrop-blur-sm"
                onClick={onClose}
            />

            <div className="relative z-10 flex w-[260px] max-w-[85vw] flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar p-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-sidebar-border pb-4">
                    <Link
                        href="/home"
                        onClick={onClose}
                        className="flex items-center gap-2.5"
                    >
                        <Image
                            src="/brand/logo.png"
                            alt="Worth"
                            width={34}
                            height={34}
                            className="size-8.5 rounded-lg"
                        />
                        <span className="text-base font-semibold tracking-tight text-foreground">
                            WORTH
                        </span>
                    </Link>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close navigation"
                        className="flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <nav className="mt-5 flex flex-1 flex-col gap-1.5">
                    {appNavItems.map((item) => {
                        const Icon = item.icon;
                        const active = item.isActive(pathname);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={onClose}
                                aria-current={active ? "page" : undefined}
                                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                                    active
                                        ? "bg-primary/10 text-primary"
                                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                }`}
                            >
                                <Icon className="size-4" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="flex flex-col gap-1.5 border-t border-sidebar-border pt-4">
                    <button
                        type="button"
                        onClick={authAction.run}
                        className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                        <LogOut className="size-4" />
                        <span>{authAction.isSignedIn ? "Logout" : "Login"}</span>
                    </button>
                </div>
            </div>
        </div>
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
