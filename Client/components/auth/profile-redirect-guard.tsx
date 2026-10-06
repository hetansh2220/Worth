"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";

import { ApiError } from "@/api";
import { useCurrentUser } from "@/hooks/users/use-current-user";

const CREATE_PROFILE_PATH = "/complete-profile";
const HOME_PATH = "/home";

export function ProfileRedirectGuard() {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, authenticated } = usePrivy();
  const currentUserQuery = useCurrentUser();
  const currentUserError = currentUserQuery.error;
  const isCompleteProfilePage = pathname === "/complete-profile";
  const profileMissing =
    currentUserError instanceof ApiError && currentUserError.status === 404;
  const hasProfile = Boolean(currentUserQuery.data?.user);

  useEffect(() => {
    if (!ready) {
      return;
    }

    if (!authenticated) {
      if (isCompleteProfilePage) {
        router.replace("/");
      }

      return;
    }

    // isPending also covers the moment right after login when the query is
    // still disabled (no Privy user id yet) — isLoading is false then, which
    // used to send brand-new users to /home before the 404 came back.
    if (currentUserQuery.isPending || currentUserQuery.isFetching) {
      return;
    }

    if (profileMissing && !isCompleteProfilePage) {
      router.replace(CREATE_PROFILE_PATH);
      return;
    }

    if (hasProfile && isCompleteProfilePage) {
      router.replace(HOME_PATH);
      return;
    }

    // Signed-in users never see the landing page again. If the profile check
    // failed for another reason, still leave the landing page for the app.
    if (pathname === "/") {
      router.replace(HOME_PATH);
    }
  }, [
    authenticated,
    currentUserQuery.isFetching,
    currentUserQuery.isPending,
    hasProfile,
    isCompleteProfilePage,
    profileMissing,
    pathname,
    ready,
    router,
  ]);

  return null;
}
