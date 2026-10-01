"use client";

import type { CSSProperties, ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AppSidebar, MobileTabBar } from "@/components/layout/app-sidebar";

// Landing and onboarding render full-bleed without the app chrome.
const BARE_ROUTES = new Set(["/", "/complete-profile"]);

export function AppShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();

    if (BARE_ROUTES.has(pathname)) {
        return <>{children}</>;
    }

    return (
        <div
            className="flex min-h-dvh flex-1 flex-col [--shell-footer-height:calc(4rem+env(safe-area-inset-bottom))] lg:pl-[72px] lg:[--shell-footer-height:0px]"
            style={{ "--shell-header-height": "0px" } as CSSProperties}
        >
            <AppSidebar />

            <main className="flex-1 pb-(--shell-footer-height)">{children}</main>

            <MobileTabBar />
        </div>
    );
}
