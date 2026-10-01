"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AppHeader } from "@/components/layout/app-header";
import {
    AppSidebar,
    MobileNavDrawer,
    MobileTabBar,
    appNavItems,
} from "@/components/layout/app-sidebar";

// Landing and onboarding render full-bleed without the app chrome.
const BARE_ROUTES = new Set(["/", "/complete-profile"]);

const EXTRA_TITLES: Record<string, string> = {
    "/market": "Market",
    "/portfolio": "Portfolio",
    "/profile": "Profile",
    "/dashboard": "Dashboard",
};

function getTitle(pathname: string) {
    if (pathname.startsWith("/creator/")) return "Creator";
    if (EXTRA_TITLES[pathname]) return EXTRA_TITLES[pathname];
    return appNavItems.find((item) => item.isActive(pathname))?.label ?? "Worth";
}

export function AppShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const [drawerOpen, setDrawerOpen] = useState(false);

    if (BARE_ROUTES.has(pathname)) {
        return <>{children}</>;
    }

    return (
        <div
            className="flex min-h-dvh flex-1 flex-col [--shell-footer-height:calc(4rem+env(safe-area-inset-bottom))] lg:pl-[72px] lg:[--shell-footer-height:0px]"
            style={{ "--shell-header-height": "64px" } as CSSProperties}
        >
            <AppSidebar />
            <MobileNavDrawer
                isOpen={drawerOpen}
                onClose={() => setDrawerOpen(false)}
            />

            <AppHeader
                title={getTitle(pathname)}
                onMenuClick={() => setDrawerOpen(true)}
            />

            <main className="flex-1 pb-(--shell-footer-height)">{children}</main>

            <MobileTabBar />
        </div>
    );
}
