"use client";

import { usePrivy } from "@privy-io/react-auth";
import { useCallback, useEffect, useRef, useState } from "react";
import { getPortfolio, getPortfolioHistory, type Portfolio, type PortfolioHistory } from "@/api/portfolio";

const portfolioRanges: PortfolioHistory["range"][] = ["1d", "7d", "30d"];

export function usePortfolio() {
  const { ready, authenticated, getAccessToken } = usePrivy();
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [history, setHistory] = useState<PortfolioHistory | null>(null);
  const [histories, setHistories] = useState<Partial<Record<PortfolioHistory["range"], PortfolioHistory>>>({});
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
      const loadedHistories = await Promise.all(
        portfolioRanges.map(async (range) => [range, await getPortfolioHistory(token, range)] as const),
      );
      const nextHistories = Object.fromEntries(loadedHistories) as Partial<Record<PortfolioHistory["range"], PortfolioHistory>>;
      setHistories(nextHistories);
      setHistory(nextHistories["7d"] ?? null);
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
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const interval = window.setInterval(refreshIfVisible, 60_000);
    const handlePortfolioUpdated = () => { void refresh(); };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    window.addEventListener("worth:portfolio-updated", handlePortfolioUpdated);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("worth:portfolio-updated", handlePortfolioUpdated);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [refresh]);

  return { portfolio, history, histories, loading, error, refresh };
}
