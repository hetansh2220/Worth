"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { Button } from "@/components/ui/button";
import { LoadingScreen } from "@/components/loading-screen";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export function LandingPage() {
  const router = useRouter();
  const { ready, authenticated, login, getAccessToken, user } = usePrivy();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const checkedRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const continueToApp = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Privy access token unavailable");
      const response = await fetch(`${API_URL}/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 404) {
        router.replace("/create-profile");
      } else if (response.ok) {
        router.replace("/dashboard");
      } else {
        throw new Error(`Profile check failed (${response.status})`);
      }
    } catch (cause) {
      console.error("Profile check failed:", cause);
      setError("Unable to connect to the server. Please start the backend and try again.");
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, router]);

  useEffect(() => {
    if (!ready || !authenticated || loading || checkedRef.current) return;
    checkedRef.current = true;
    console.log("Privy user ID:", user?.id);
    void continueToApp();
  }, [authenticated, continueToApp, loading, ready, user?.id]);

  async function handleLogin() {
    if (!ready || loading) return;
    checkedRef.current = false;
    if (!authenticated) {
      login();
      return;
    }

    await continueToApp();
  }

  if (!mounted || !ready || loading) {
    return <LoadingScreen label={loading ? "Checking profile" : "Loading Worth"} />;
  }

  return (
    <main className="min-h-svh bg-background text-foreground">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between border-b border-border/60 px-5 sm:px-8">
        <span className="text-lg font-semibold tracking-tight">Worth</span>
        <Button onClick={() => void handleLogin()} disabled={!ready || loading}>
          {loading ? "Checking profile..." : "Login"}
        </Button>
      </nav>
      {error && <p role="alert" className="mx-auto max-w-7xl px-5 pt-4 text-sm text-destructive sm:px-8">{error}</p>}
      <section className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl items-center px-5 py-20 sm:px-8">
        <div className="max-w-2xl">
          <p className="mb-5 text-sm font-medium uppercase tracking-[0.2em] text-primary">Your time has value</p>
          <h1 className="text-5xl font-semibold tracking-tight sm:text-7xl">Discover what your time is worth.</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-muted-foreground">Connect with people, access their time, and build meaningful communities around the work you value.</p>
          <Button size="lg" className="mt-8" onClick={() => void handleLogin()} disabled={!ready || loading}>Get started</Button>
        </div>
      </section>
    </main>
  );
}
