"use client";

import { Clock, MessageSquare, Users, Video, type LucideIcon } from "lucide-react";
import type { Offering } from "@/data/market";
import { Switch } from "@/components/ui/switch";

const ICONS: Record<string, LucideIcon> = {
    dm: MessageSquare,
    group: Users,
    call: Video,
};

type OfferingsEditorProps = {
    offerings: Offering[];
    onChange: (offerings: Offering[]) => void;
};

// What holders can redeem your minutes for: toggle each offering and set its
// minute cost.
export function OfferingsEditor({ offerings, onChange }: OfferingsEditorProps) {
    const update = (id: string, patch: Partial<Offering>) =>
        onChange(offerings.map((o) => (o.id === id ? { ...o, ...patch } : o)));

    return (
        <ul className="divide-y divide-border">
            {offerings.map((offering) => {
                const Icon = ICONS[offering.id] ?? Clock;
                return (
                    <li
                        key={offering.id}
                        className={`flex items-center gap-3 py-3 transition-opacity ${
                            offering.enabled ? "" : "opacity-50"
                        }`}
                    >
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-[#121316] text-primary">
                            <Icon className="size-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[#F5F7FA]">
                                {offering.title}
                            </p>
                            <p className="truncate text-[11px] text-[#8B9099]">
                                {offering.description}
                            </p>
                        </div>

                        <label className="flex shrink-0 items-center gap-1 rounded-lg border border-border bg-[#121316] px-2 py-1 focus-within:border-primary/40">
                            <input
                                type="text"
                                inputMode="numeric"
                                aria-label={`${offering.title} minutes`}
                                value={offering.minutes}
                                disabled={!offering.enabled}
                                onChange={(e) =>
                                    update(offering.id, {
                                        minutes: Number(e.target.value.replace(/\D/g, "")) || 0,
                                    })
                                }
                                className="w-7 bg-transparent text-right text-xs font-semibold tabular-nums text-[#F5F7FA] outline-none"
                            />
                            <span className="text-[10px] text-[#8B9099]">min</span>
                        </label>

                        <Switch
                            size="sm"
                            checked={offering.enabled}
                            onCheckedChange={(enabled) => update(offering.id, { enabled })}
                            label={offering.title}
                        />
                    </li>
                );
            })}
        </ul>
    );
}
