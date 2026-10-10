"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import AppSidebar from "@/components/app-sidebar";
import { Navbar } from "@/components/navbar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const isDashboardPage = ["/dashboard", "/earnings", "/explore", "/chats", "/settings"].some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (!isDashboardPage) return <>{children}</>;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <Navbar />
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
