"use client";

import { usePrivy } from "@privy-io/react-auth";
import { useCallback, useEffect, useRef, useState } from "react";
import { getPortfolio, type Portfolio } from "@/api/portfolio";

export function usePortfolio() {
  const { ready, authenticated, getAccessToken } = usePrivy();
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const requestInFlight = useRef(false);
  const hasLoaded = useRef(false);

  const refresh = useCallback(async () => {
    if (!ready || !authenticated) {
      setPortfolio(null);
      setLoading(false);
      return;
    }
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setLoading(!hasLoaded.current);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Privy access token unavailable");
      setPortfolio(await getPortfolio(token));
      hasLoaded.current = true;
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause : new Error("Could not load portfolio"));
    } finally {
      requestInFlight.current = false;
      setLoading(false);
    }
  }, [authenticated, getAccessToken, ready]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const interval = window.setInterval(() => void refresh(), 15_000);
    const handlePortfolioUpdated = () => { void refresh(); };
    window.addEventListener("worth:portfolio-updated", handlePortfolioUpdated);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("worth:portfolio-updated", handlePortfolioUpdated);
    };
  }, [refresh]);

  return { portfolio, loading, error, refresh };
}
