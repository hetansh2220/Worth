"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { CardholderIcon, CompassIcon, HouseIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

const pageTitles: Record<string, string> = {
  dashboard: "Dashboard",
  earnings: "Earnings",
  explore: "Explore",
  chats: "Chats",
  settings: "Settings",
};

export function Navbar() {
  const pathname = usePathname();
  const section = pathname.split("/")[1] || "home";
  const title = pageTitles[section] ?? "Worth";
  const PageIcon = section === "earnings" ? CardholderIcon : section === "explore" ? CompassIcon : HouseIcon;

  if (!["/dashboard", "/earnings", "/explore"].includes(pathname)) return null;

  return (
    <header className="sticky top-0 z-30 mb-4 grid h-16 shrink-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-4 border-b bg-background px-4 md:grid-cols-[1fr_minmax(0,24rem)_1fr]">
      <Breadcrumb>
        <BreadcrumbList className="gap-2 text-sm">
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/dashboard" />} className="inline-flex items-center gap-2">
              <PageIcon className="size-5" aria-hidden="true" />
              Overview
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>/</BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>{title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div role="search" className="relative w-full">
        <MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" aria-label="Search" placeholder="Search…" className="pl-9" />
      </div>
    </header>
  );
}
