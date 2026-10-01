import { MessageSquare, Users, Video, type LucideIcon } from "lucide-react";

export type ProductId = "dm" | "group" | "meet";

export type ProductDefinition = {
    id: ProductId;
    title: string;
    description: string;
    icon: LucideIcon;
    /** "price" = USD amount; "minutes" = whole minutes a holder must hold. */
    kind: "price" | "minutes";
    /** Shown after the value, e.g. "$2 / message" or "17 minutes required". */
    unit: string;
    sheetTitle: string;
    sheetDescription: string;
    setLabel: string;
    presets: number[];
};

// WORTH offers exactly these three products, in this order.
export const PRODUCTS: ProductDefinition[] = [
    {
        id: "dm",
        title: "Direct Message",
        description: "Earn each time your fans DM you for quick questions and consultations.",
        icon: MessageSquare,
        kind: "price",
        unit: "message",
        sheetTitle: "Set your fixed price",
        sheetDescription: "Your price per message, for everyone.",
        setLabel: "Set your fixed price",
        presets: [5, 10, 25],
    },
    {
        id: "group",
        title: "Group Chat",
        description: "Let fans join a gated group chat for community-driven discussions.",
        icon: Users,
        kind: "minutes",
        unit: "minutes required",
        sheetTitle: "Set required minutes",
        sheetDescription: "The minimum minutes someone must hold to join your group chat.",
        setLabel: "Set required minutes",
        presets: [5, 10, 25],
    },
    {
        id: "meet",
        title: "Meet",
        description: "Let fans book 1-on-1 video calls with you for face-to-face guidance.",
        icon: Video,
        kind: "price",
        unit: "minute",
        sheetTitle: "Set your fixed price",
        sheetDescription: "Your price per minute, for all video calls.",
        setLabel: "Set your fixed price",
        presets: [5, 10, 25],
    },
];

export function formatProductValue(product: ProductDefinition, value: number) {
    if (product.kind === "minutes") {
        return { amount: `${value}`, suffix: value === 1 ? "minute required" : product.unit };
    }
    const amount = Number.isInteger(value) ? `$${value}` : `$${value.toFixed(2)}`;
    return { amount, suffix: `/ ${product.unit}` };
}
