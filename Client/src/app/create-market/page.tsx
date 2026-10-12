"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { ArrowLeftIcon, ChatCircleDotsIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/users";
import { createMarket, type MarketType, type PaymentType, type AccessRule } from "@/api/markets";
import { ServicePricingDialog, type ServicePricing } from "@/components/dialogs/service-pricing-dialog";
import { startXConnection } from "@/api/x";
import { launchCreatorToken } from "@/api/creator-tokens";

export default function CreateMarketPage() {
  const router = useRouter();
  const { getAccessToken } = usePrivy();
  const { user } = useCurrentUser();
  const [marketType, setMarketType] = useState<MarketType>("dm");
  const [dmPricing, setDmPricing] = useState<ServicePricing>({ unit: "token", amount: 1 });
  const [groupPricing, setGroupPricing] = useState<ServicePricing>({ unit: "holders", amount: 1 });
  const [pricingOpen, setPricingOpen] = useState(false);
  const [dmConfigured, setDmConfigured] = useState(false);
  const [groupConfigured, setGroupConfigured] = useState(false);
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const finishingRef = useRef(false);

  type MarketInput = { marketType: MarketType; paymentType: PaymentType; accessRule: AccessRule; priceAmount?: number };
  async function finishMarket(inputs: MarketInput[]) {
    if (!user) throw new Error("Create your profile first.");
    const token = await getAccessToken();
    if (!token) throw new Error("Authentication token unavailable.");
    if (!user.token) {
      setProgress("Launching your creator token…");
      const firstName = user.displayName.trim().split(/\s+/)[0] || user.username;
      const symbol = firstName.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 10) || "WORTH";
      await launchCreatorToken(token, { name: `${firstName}'s time`, symbol, description: user.bio });
    }
    setProgress("Creating your markets…");
    await Promise.all(inputs.map((input) => createMarket(input, token)));
    localStorage.removeItem("worth:pending-market");
    setProgress("Market created. Redirecting…");
    router.replace("/explore");
  }

  useEffect(() => {
    if (!user || finishingRef.current || new URLSearchParams(window.location.search).get("x") !== "connected") return;
    const raw = localStorage.getItem("worth:pending-market");
    if (!raw) return;
    finishingRef.current = true;
    const input = JSON.parse(raw) as MarketInput[];
    setPending(true);
    void finishMarket(input).catch((cause) => setError(cause instanceof Error ? cause.message : "Could not finish market creation.")).finally(() => setPending(false));
  }, [user]);

  async function submit() {
    setPending(true); setProgress("Preparing your market…"); setError("");
    try {
      if (!user) throw new Error("Create your profile first.");
      if (!dmConfigured || !groupConfigured) throw new Error("Configure both Direct messages and Private community before creating your market.");
      const token = await getAccessToken();
      if (!token) throw new Error("Authentication token unavailable.");
      const toInput = (type: MarketType, value: ServicePricing): MarketInput => ({ marketType: type, paymentType: type === "group" || type === "dm" ? "token" : value.unit === "token" ? "token" : "usdc", accessRule: value.unit === "holders" ? "holders" : value.unit === "minutes" ? "minutes" : "fixed", priceAmount: value.unit === "holders" ? undefined : value.amount });
      const inputs = [toInput("dm", dmPricing), toInput("group", groupPricing)];
      if (user.xConnected !== true) {
        localStorage.setItem("worth:pending-market", JSON.stringify(inputs));
        const result = await startXConnection(token);
        window.location.assign(result.url);
        return;
      }
      await finishMarket(inputs);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create market.");
    } finally { setPending(false); setProgress(""); }
  }

  return <main className="min-h-svh bg-background p-4 text-foreground sm:p-8"><div className="mx-auto max-w-3xl space-y-8">
    <Button variant="ghost" className="-ml-3 gap-2" onClick={() => router.back()}><ArrowLeftIcon /> Back</Button>
    <header className="space-y-3"><p className="text-sm font-medium uppercase tracking-[0.2em] text-primary">Creator setup</p><h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Create your time market</h1><p className="max-w-xl text-muted-foreground">Choose how people can access your time. You can adjust the details after the market is created.</p></header>
    <div className="grid gap-4 sm:grid-cols-2">
      <button type="button" onClick={() => { setMarketType("dm"); setPricingOpen(true); }} className={`rounded-2xl border p-5 text-left transition-colors ${dmConfigured ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted/40"}`}><ChatCircleDotsIcon className="mb-8 size-7 text-primary" /><p className="text-lg font-medium">Direct messages</p><p className="mt-2 text-sm text-muted-foreground">{dmConfigured ? "Pricing configured" : "Choose how users pay to message you."}</p></button>
      <button type="button" onClick={() => { setMarketType("group"); setPricingOpen(true); }} className={`rounded-2xl border p-5 text-left transition-colors ${groupConfigured ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted/40"}`}><UsersThreeIcon className="mb-8 size-7 text-primary" /><p className="text-lg font-medium">Private community</p><p className="mt-2 text-sm text-muted-foreground">{groupConfigured ? "Access configured" : "Choose who can join your private group."}</p></button>
    </div>
    <ServicePricingDialog key={marketType} open={pricingOpen} onOpenChange={setPricingOpen} hideTrigger type={marketType === "dm" ? "dms" : "group"} value={marketType === "dm" ? dmPricing : groupPricing} onSave={(next) => { if (marketType === "dm") { setDmPricing(next); setDmConfigured(true); } else { setGroupPricing(next); setGroupConfigured(true); } }} />
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex items-center justify-end gap-4">
      {pending && <p className="text-sm text-muted-foreground" role="status">{progress}</p>}
      <Button size="lg" onClick={() => void submit()} disabled={pending || !dmConfigured || !groupConfigured}>{pending ? progress || "Creating markets…" : "Create market"}</Button>
    </div>
  </div></main>;
}
