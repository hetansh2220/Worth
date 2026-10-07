"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AppSidebar, MobileTabBar } from "@/components/layout/app-sidebar";
import { MobileTopBar } from "@/components/layout/mobile-top-bar";

// Landing and onboarding render full-bleed without the app chrome.
const BARE_ROUTES = new Set(["/", "/complete-profile"]);

export function AppShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();

    if (BARE_ROUTES.has(pathname)) {
        return <>{children}</>;
    }

    // --shell-header-height: the phone/tablet top bar (none on desktop, where the sidebar takes over).
    // --shell-footer-height: the phone/tablet bottom tab bar.
    return (
        <div className="flex min-h-dvh flex-1 flex-col [--shell-header-height:3.5rem] [--shell-footer-height:calc(4rem+env(safe-area-inset-bottom))] lg:pl-[72px] lg:[--shell-header-height:0px] lg:[--shell-footer-height:0px]">
            <AppSidebar />
            <MobileTopBar />

            <main className="flex-1 pb-(--shell-footer-height)">{children}</main>

            <MobileTabBar />
        </div>
    );
}
