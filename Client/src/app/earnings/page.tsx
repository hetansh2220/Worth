import { EarningsScreen } from "@/components/earnings/earnings-screen";

// Earnings loads authenticated, live wallet data on the client and cannot be
// statically validated for Next.js instant navigation.
export const instant = false;

export default function EarningsPage() {
  return <EarningsScreen />;
}
