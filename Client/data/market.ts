import { creators, type Creator } from "@/data/creators";

// Mock market data (trades, holders, offerings) until the trading backend
// exists. Everything is derived deterministically from a seed string so the
// server and client render identical markup.

export type Trade = {
    id: string;
    side: "buy" | "sell";
    account: string;
    minutes: number;
    price: number;
    minutesAgo: number;
};

export type Holder = {
    account: string;
    image?: string;
    minutes: number;
};

export type Holding = {
    creator: Creator;
    minutes: number;
    avgCost: number;
};

export type Offering = {
    id: string;
    title: string;
    description: string;
    minutes: number;
    unit: string;
    enabled: boolean;
};

const ACCOUNTS = [
    "kai.eth",
    "degen.sol",
    "0xmaya",
    "anon_42",
    "lumen",
    "vex.sol",
    "orbit",
    "nadia.sol",
    "hikari",
    "block_ben",
    "sora.sol",
    "juno",
];

function seededRandom(seed: string) {
    let s = 0;
    for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) | 0;
    s = Math.abs(s) || 1;
    return () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
}

export function getMockTrades(seed: string, basePrice: number, count = 10): Trade[] {
    const rand = seededRandom(`trades_${seed}`);
    let minutesAgo = 1;
    return Array.from({ length: count }, (_, i) => {
        minutesAgo += Math.floor(rand() * 40) + 2;
        return {
            id: `${seed}-${i}`,
            side: rand() > 0.28 ? "buy" : "sell",
            account: ACCOUNTS[Math.floor(rand() * ACCOUNTS.length)],
            minutes: [5, 10, 15, 30, 60][Math.floor(rand() * 5)],
            price: Number((basePrice * (0.94 + rand() * 0.1)).toFixed(2)),
            minutesAgo,
        };
    });
}

export function getMockHolders(seed: string, count = 8): Holder[] {
    const rand = seededRandom(`holders_${seed}`);
    const used = new Set<string>();
    const holders: Holder[] = [];
    while (holders.length < count && used.size < ACCOUNTS.length) {
        const account = ACCOUNTS[Math.floor(rand() * ACCOUNTS.length)];
        if (used.has(account)) continue;
        used.add(account);
        holders.push({ account, minutes: Math.floor(rand() * 140) + 10 });
    }
    return holders.sort((a, b) => b.minutes - a.minutes);
}

export function getMockHoldings(seed: string): Holding[] {
    const rand = seededRandom(`holdings_${seed}`);
    return creators
        .filter(() => rand() > 0.35)
        .slice(0, 4)
        .map((creator) => {
            const price = parseFloat(creator.price.replace(/[^0-9.]/g, "")) || 0;
            return {
                creator,
                minutes: [5, 10, 15, 30, 45][Math.floor(rand() * 5)],
                avgCost: Number((price * (0.8 + rand() * 0.3)).toFixed(2)),
            };
        });
}

export const defaultOfferings: Offering[] = [
    {
        id: "dm",
        title: "Direct message",
        description: "Holders can message you 1-on-1.",
        minutes: 1,
        unit: "per message",
        enabled: true,
    },
    {
        id: "group",
        title: "Holder group chat",
        description: "Access to your private holder circle.",
        minutes: 15,
        unit: "held",
        enabled: true,
    },
    {
        id: "call",
        title: "Video call",
        description: "Live 1-on-1 session booked on your calendar.",
        minutes: 30,
        unit: "per call",
        enabled: true,
    },
];

export function formatAgo(minutesAgo: number): string {
    if (minutesAgo < 60) return `${minutesAgo}m ago`;
    const hours = Math.floor(minutesAgo / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
}

export function formatUsd(value: number): string {
    return value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: value >= 1000 ? 0 : 2,
    });
}
