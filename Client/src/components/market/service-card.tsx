"use client";

import { useEffect, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { ChatCircleDotsIcon, ChatsTeardropIcon, CheckIcon, TrashIcon } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { ServicePricingDialog, type ServicePricing } from "@/components/dialogs/service-pricing-dialog";
import { getMyMarket, updateMarket, type AccessRule, type PaymentType } from "@/api/markets";

type ServiceCardProps = {
  type: "dms" | "group";
};

export function ServiceCard({ type }: ServiceCardProps) {
  const { getAccessToken } = usePrivy();
  const [active, setActive] = useState(true);
  const [notice, setNotice] = useState("");
  const isDms = type === "dms";
  const [pricing, setPricing] = useState<ServicePricing>({ unit: isDms ? "usdc" : "minutes", amount: isDms ? 1 : 25 });
  const [loading, setLoading] = useState(true);
  const priceLabel = `${pricing.unit === "usdc" ? `${pricing.amount} USDC` : pricing.unit === "token" ? "Creator token" : `${pricing.amount} ${pricing.amount === 1 ? "minute" : "minutes"}`}`;
  const actionClass = "h-10 w-full rounded-lg border-border bg-transparent bg-none shadow-none dark:border-border dark:bg-transparent";
  const Icon = isDms ? ChatCircleDotsIcon : ChatsTeardropIcon;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const result = await getMyMarket(isDms ? "dm" : "group", token);
        if (cancelled) return;
        const market = result.market;
        setPricing({
          unit: market.accessRule === "holders" ? "holders" : market.accessRule === "minutes" ? "minutes" : market.paymentType === "token" ? "token" : "usdc",
          amount: market.accessRule === "holders" ? 1 : Number(market.priceAmount ?? 1),
        });
      } catch {
        // A missing market is a valid initial state for this settings card.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [getAccessToken, isDms]);

  async function savePricing(next: ServicePricing) {
    setPricing(next);
    setNotice("");
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Authentication token unavailable.");
      const accessRule: AccessRule = next.unit === "holders" ? "holders" : next.unit === "minutes" ? "minutes" : "fixed";
      const paymentType: PaymentType = next.unit === "token" ? "token" : "usdc";
      await updateMarket({ marketType: isDms ? "dm" : "group", paymentType, accessRule, priceAmount: accessRule === "holders" ? undefined : next.amount }, token);
      setNotice("Pricing saved.");
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Could not save pricing.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="relative flex size-14 items-center justify-center rounded-lg bg-muted text-primary">
            <Icon size={28} aria-hidden="true" />
          </div>
          <Badge variant="secondary" className="h-auto rounded-full px-3 py-2 whitespace-normal">{isDms ? `${priceLabel} per message` : (pricing.unit === "minutes" || pricing.unit === "holders") ? `Must hold at least ${priceLabel}` : `${priceLabel} for access`}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-3">
        <div className="space-y-2">
          <CardTitle>{isDms ? "Direct Message" : "Group Chat"}</CardTitle>
          <CardDescription className="text-base">{isDms ? "Get paid every time you answer a direct message." : "Create a group chat to connect with many users at once."}</CardDescription>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <ServicePricingDialog type={type} value={pricing} onSave={(next) => void savePricing(next)} triggerClassName={actionClass} />
            <Button type="button" variant="outline" className={actionClass} onClick={() => {
              setActive(!active);
              setNotice(`${isDms ? "DMs" : "Group Chat"} ${active ? "deactivated" : "activated"} in this session.`);
            }}>{active ? <TrashIcon aria-hidden="true" /> : <CheckIcon aria-hidden="true" />}{active ? "Deactivate" : "Activate"}</Button>
        </div>
          {loading ? <p className="text-sm text-muted-foreground">Loading market settings…</p> : notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
      </CardContent>
    </Card>
  );
}
