export function parsePrice(price: string): number {
    return parseFloat(price.replace(/[^0-9.]/g, "")) || 0;
}

export function formatChange(change: number): string {
    return `${change >= 0 ? "+" : "-"}${Math.abs(change).toFixed(2)}%`;
}
