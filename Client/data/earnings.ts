import { creators } from "@/data/creators";

// Mock earnings data until settlement is wired to the chain. Values are
// derived deterministically from a seed so a user's numbers stay stable
// across renders; only the date labels depend on "today".

export type EarningsPeriod = "daily" | "weekly" | "monthly";

export type EarningsBucket = {
    label: string;
    amount: number;
    newHolders: number;
};

export type TimeHolder = {
    id: string;
    name: string;
    image: string;
    minutesHeld: number;
    change: number;
    value: number;
};

export type EarningEvent = {
    id: string;
    holder: string;
    image: string;
    kind: "purchase" | "redemption";
    minutes: number;
    amount: number;
    date: Date;
};

export const periodOptions: { value: EarningsPeriod; label: string }[] = [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
];

// How many buckets each period can show; the first entry is the default.
export const rangeOptions: Record<EarningsPeriod, number[]> = {
    daily: [14, 7, 30],
    weekly: [12, 8, 26],
    monthly: [12, 6],
};

const DAY_MS = 24 * 60 * 60 * 1000;

function seededRandom(seed: string) {
    let s = 0;
    for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) | 0;
    s = Math.abs(s) || 1;
    return () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
}

function startOfToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

// Start date of bucket `index` (0 = oldest) for a range of `count` buckets.
function bucketStart(period: EarningsPeriod, count: number, index: number): Date {
    const today = startOfToday();
    const back = count - 1 - index;
    if (period === "daily") return new Date(today.getTime() - back * DAY_MS);
    if (period === "weekly") return new Date(today.getTime() - (back * 7 + 6) * DAY_MS);
    return new Date(today.getFullYear(), today.getMonth() - back, 1);
}

function formatShortDate(date: Date, period: EarningsPeriod) {
    return period === "monthly"
        ? date.toLocaleDateString("en-GB", { month: "short", year: "2-digit" })
        : date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// "7 Mar to 20 Mar" style label for a range option.
export function formatRangeLabel(period: EarningsPeriod, count: number) {
    const start = formatShortDate(bucketStart(period, count, 0), period);
    const end = formatShortDate(startOfToday(), period);
    return `${start} to ${end}`;
}

export function getMockEarnings(
    seed: string,
    period: EarningsPeriod,
    count: number,
    pricePerMinute: number,
): EarningsBucket[] {
    const rand = seededRandom(`earnings_${seed}_${period}`);
    const scale = period === "daily" ? 1 : period === "weekly" ? 6 : 24;

    // Generate the longest range once so shorter ranges are a suffix of it
    // and switching ranges doesn't reshuffle the recent bars.
    const maxCount = Math.max(...rangeOptions[period]);
    const all = Array.from({ length: maxCount }, () => {
        // Some quiet buckets, like real creator income.
        const quiet = rand() < 0.3;
        const minutes = quiet ? 0 : Math.round((10 + rand() * 90) * scale);
        return {
            amount: Number((minutes * pricePerMinute).toFixed(2)),
            newHolders: quiet ? 0 : Math.floor(rand() * 4 * Math.sqrt(scale)) + 1,
        };
    });

    return all.slice(maxCount - count).map((bucket, i) => ({
        ...bucket,
        label: formatShortDate(bucketStart(period, count, i), period),
    }));
}

export function getMockTimeHolders(
    seed: string,
    pricePerMinute: number,
    count = 12,
): TimeHolder[] {
    const rand = seededRandom(`time_holders_${seed}`);
    const names = [
        ...creators.map((c) => ({ name: c.name, image: c.image })),
        { name: "Kawz", image: creators[3]?.image ?? "" },
        { name: "Pedro", image: creators[1]?.image ?? "" },
        { name: "toly", image: creators[4]?.image ?? "" },
        { name: "0xdesigner", image: creators[2]?.image ?? "" },
        { name: "nadia.sol", image: "" },
        { name: "hikari", image: "" },
    ];

    return names
        .slice(0, count)
        .map((person, i) => {
            const minutesHeld = Number((5 + rand() * 140).toFixed(2));
            return {
                id: `${seed}-holder-${i}`,
                name: person.name,
                image: person.image,
                minutesHeld,
                change: Number((rand() * 26 - 6).toFixed(2)),
                value: Number((minutesHeld * pricePerMinute).toFixed(2)),
            };
        })
        .sort((a, b) => b.value - a.value);
}

export function getMockEarningEvents(
    seed: string,
    holders: TimeHolder[],
    pricePerMinute: number,
    count = 16,
): EarningEvent[] {
    const rand = seededRandom(`earning_events_${seed}`);
    const now = Date.now();
    let hoursAgo = 0;

    return Array.from({ length: count }, (_, i) => {
        hoursAgo += Math.floor(rand() * 20) + 3;
        const holder = holders[Math.floor(rand() * holders.length)];
        const minutes = [1, 5, 10, 15, 30][Math.floor(rand() * 5)];
        return {
            id: `${seed}-event-${i}`,
            holder: holder?.name ?? "Unknown user",
            image: holder?.image ?? "",
            kind: rand() > 0.3 ? "purchase" : "redemption",
            minutes,
            amount: Number((minutes * pricePerMinute * (0.95 + rand() * 0.1)).toFixed(2)),
            date: new Date(now - hoursAgo * 60 * 60 * 1000),
        };
    });
}
