"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import AppSidebar from "@/components/app-sidebar";
import { Navbar } from "@/components/navbar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { LoadingScreen } from "@/components/loading-screen";
import { useCurrentUser } from "@/hooks/users";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading: userLoading } = useCurrentUser();

  const isDashboardPage = ["/dashboard", "/earnings", "/explore", "/chats", "/settings"].some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  const creatorOnlyPage = pathname === "/earnings" || pathname.startsWith("/settings/market");
  useEffect(() => {
    if (creatorOnlyPage && !userLoading && !user?.token) router.replace("/create-market");
  }, [creatorOnlyPage, router, user?.token, userLoading]);

  if (!isDashboardPage) return <>{children}</>;

  if (creatorOnlyPage && (userLoading || !user?.token)) {
    return <LoadingScreen label="Opening market setup" />;
  }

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
