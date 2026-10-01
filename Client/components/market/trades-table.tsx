import { formatAgo, formatUsd, type Trade } from "@/data/market";

// Trade history for one creator's minutes. Price and total columns drop out on
// narrow screens so a row never wraps.
export function TradesTable({ trades }: { trades: Trade[] }) {
    if (trades.length === 0) {
        return (
            <p className="py-10 text-center text-xs text-[#8B9099]">No trades yet.</p>
        );
    }

    return (
        <table className="w-full text-left text-xs">
            <thead>
                <tr className="border-b border-border text-[11px] text-[#8B9099]">
                    <th className="py-2.5 pr-3 font-medium">Type</th>
                    <th className="py-2.5 pr-3 font-medium">Account</th>
                    <th className="py-2.5 pr-3 text-right font-medium">Minutes</th>
                    <th className="hidden py-2.5 pr-3 text-right font-medium sm:table-cell">Price</th>
                    <th className="hidden py-2.5 pr-3 text-right font-medium md:table-cell">Total</th>
                    <th className="py-2.5 text-right font-medium">Time</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-border">
                {trades.map((trade) => (
                    <tr key={trade.id} className="transition-colors hover:bg-[#121316]">
                        <td className="py-2.5 pr-3">
                            <span
                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                    trade.side === "buy"
                                        ? "bg-[#22C55E]/10 text-[#22C55E]"
                                        : "bg-[#EF4444]/10 text-[#EF4444]"
                                }`}
                            >
                                {trade.side}
                            </span>
                        </td>
                        <td className="max-w-[120px] truncate py-2.5 pr-3 font-medium text-[#F5F7FA]">
                            {trade.account}
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums text-[#F5F7FA]">
                            {trade.minutes}
                        </td>
                        <td className="hidden py-2.5 pr-3 text-right tabular-nums text-[#8B9099] sm:table-cell">
                            {formatUsd(trade.price)}
                        </td>
                        <td className="hidden py-2.5 pr-3 text-right tabular-nums text-[#F5F7FA] md:table-cell">
                            {formatUsd(trade.price * trade.minutes)}
                        </td>
                        <td className="py-2.5 text-right tabular-nums text-[#8B9099]">
                            {formatAgo(trade.minutesAgo)}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
