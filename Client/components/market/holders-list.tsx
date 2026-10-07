import type { Holder } from "@/data/market";

// Ranked holders with a share-of-supply bar.
export function HoldersList({ holders }: { holders: Holder[] }) {
    const total = holders.reduce((sum, h) => sum + h.minutes, 0) || 1;

    if (holders.length === 0) {
        return <p className="py-10 text-center text-xs text-[#8B9099]">No holders yet.</p>;
    }

    return (
        <ol className="divide-y divide-border">
            {holders.map((holder, i) => {
                const share = (holder.minutes / total) * 100;
                return (
                    <li key={holder.account} className="flex items-center gap-3 py-2.5">
                        <span className="w-5 shrink-0 text-center text-xs font-semibold tabular-nums text-[#555A63]">
                            {i + 1}
                        </span>
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold uppercase text-primary">
                            {holder.account.charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-3">
                                <p className="truncate text-xs font-medium text-[#F5F7FA]">
                                    {holder.account}
                                </p>
                                <p className="shrink-0 text-xs tabular-nums text-[#F5F7FA]">
                                    {holder.minutes} min
                                    <span className="ml-1.5 text-[#8B9099]">{share.toFixed(1)}%</span>
                                </p>
                            </div>
                            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#1C1D21]">
                                <div
                                    className="h-full rounded-full bg-primary/70"
                                    style={{ width: `${share}%` }}
                                />
                            </div>
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
