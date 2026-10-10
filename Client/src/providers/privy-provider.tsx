"use client";

import type { ReactNode } from "react";
import { PrivyProvider as PrivyAuthProvider } from "@privy-io/react-auth";

export function PrivyProvider({ children }: { children: ReactNode }) {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;

  if (!appId) {
    return <>{children}</>;
  }

  return (
    <PrivyAuthProvider
      appId={appId}
      config={{
        loginMethods: ["email", "google"],
        embeddedWallets: {
          solana: { createOnLogin: "users-without-wallets" },
        },
        appearance: { theme: "dark", accentColor: "#79AFFF" },
      }}
    >
      {children}
    </PrivyAuthProvider>
  );
}
