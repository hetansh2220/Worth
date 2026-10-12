"use client";

import Image from "next/image";
import { useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import {
  HouseIcon,
  CardholderIcon,
  CompassIcon,
  ChatsTeardropIcon,
  UserIcon,
  MoneyIcon,
  SignOutIcon,
} from "@phosphor-icons/react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useCurrentUser } from "@/hooks/users";

const groups = [
  {
    title: "Overview",
    items: [
      { title: "Home", href: "/dashboard", icon: HouseIcon },
      { title: "Earnings", href: "/earnings", icon: CardholderIcon },
      { title: "Explore", href: "/explore", icon: CompassIcon },
      { title: "Chats", href: "/chats", icon: ChatsTeardropIcon },
    ],
  },
  {
    title: "Settings",
    items: [
      { title: "Profile", href: "/settings/profile", icon: UserIcon },
      { title: "Market", href: "/settings/market", icon: MoneyIcon },
    ],
  },
];

export default function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { setOpenMobile } = useSidebar();
  const { logout } = usePrivy();
  const { user } = useCurrentUser();
  const logoutInFlight = useRef(false);
  const displayName = user?.displayName ?? "Worth user";
  const hasMarket = Boolean(user?.token);
  const visibleGroups = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => hasMarket || !["/earnings", "/settings/market"].includes(item.href)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <Sidebar>
      <SidebarHeader className="h-16 shrink-0 justify-start px-4 py-4">
        <button
          type="button"
          className="flex w-fit cursor-pointer items-center  rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
          onClick={() => {
            setOpenMobile(false);
            router.push("/dashboard");
          }}
          aria-label="Go to dashboard"
        >
          <Image
            src="/logo.png"
            alt="Worth"
            width={74}
            height={74}
            priority
            className="size-12 object-contain"
          />
          <span className="text-lg font-semibold tracking-tight">Worth</span>
        </button>
      </SidebarHeader>
      <SidebarContent className="gap-5 px-3 pt-4">
        {visibleGroups.map((group) => (
          <SidebarGroup key={group.title} className="p-0">
            <SidebarGroupLabel className="px-4">
              {group.title}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <nav aria-label={group.title}>
                <SidebarMenu className="gap-1">
                  {group.items.map((item) => {
                    const isActive =
                      pathname === item.href ||
                      (item.href !== "/" &&
                        pathname.startsWith(`${item.href}/`));

                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          className="relative h-[42px] gap-3 rounded-md px-4 text-sm text-muted-foreground transition-colors hover:text-foreground data-active:bg-sidebar-accent data-active:text-foreground data-active:shadow-[inset_0_1px_1px_0_#ffffff12] before:pointer-events-none before:absolute before:inset-y-0 before:right-0 before:w-20 before:bg-linear-to-l before:from-primary/30 before:to-transparent before:opacity-0 data-active:before:opacity-100 after:pointer-events-none after:absolute after:inset-y-2 after:right-0 after:w-1 after:rounded-l-full after:bg-primary after:shadow-[0_0_16px_4px_var(--primary)] after:opacity-0  data-active:after:opacity-100 [&>svg]:relative [&>svg]:z-10 [&>svg]:size-5 [&>span]:relative [&>span]:z-10"
                          render={<Link href={item.href} />}
                          isActive={isActive}
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => setOpenMobile(false)}
                        >
                          <item.icon
                            weight={isActive ? "fill" : "regular"}
                            aria-hidden="true"
                          />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </nav>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              type="button"
              className="relative h-[42px] gap-3 rounded-md px-4 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground [&>svg]:size-5"
              onClick={async () => {
                if (logoutInFlight.current) return;
                logoutInFlight.current = true;
                try {
                  await logout();
                } catch (cause) {
                  // A stale Privy session can make logout return 400. The local
                  // app should still leave the authenticated area in that case.
                  console.warn("Privy logout failed; redirecting locally", cause);
                } finally {
                  logoutInFlight.current = false;
                  router.replace("/");
                }
              }}
            >
              <SignOutIcon
                size={20}
                className="size-5 shrink-0"
                aria-hidden="true"
              />
              <span>Log out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <Avatar className="size-10 shrink-0">
            <AvatarImage src={user?.avatar} alt={displayName} />
            <AvatarFallback>
              {displayName.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="flex min-w-0 flex-col items-start justify-center text-left">
            <p className="truncate text-sm font-medium leading-5">
              {displayName}
            </p>
            <p className="truncate text-xs leading-5 text-muted-foreground">
              @{user?.username ?? "username"}
            </p>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
