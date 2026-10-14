import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileOverview } from "@/components/profile/profile-overview";
import { ProfileTradingChart } from "@/components/profile/profile-trading-chart";
import { ProfileTradingPanel } from "@/components/profile/profile-trading-panel";
import { ProfileReviews } from "@/components/profile/profile-reviews";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type ProfilePageProps = {
  params: Promise<{ username: string }>;
};

async function getUsername(params: ProfilePageProps["params"]) {
  const { username } = await params;
  if (
    !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,29}$/.test(username) ||
    username === "settings"
  ) {
    notFound();
  }
  return username;
}

export async function generateMetadata({
  params,
}: ProfilePageProps): Promise<Metadata> {
  const username = await getUsername(params);
  return { title: `@${username} | Worth` };
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const username = await getUsername(params);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
  const response = await fetch(`${apiUrl}/users/${encodeURIComponent(username)}`, { cache: "no-store" }).catch(() => null);
  const result = response?.ok ? await response.json().catch(() => null) : null;
  const profile = result?.user;
  const marketsResponse = await fetch(`${apiUrl}/markets?limit=100`, { cache: "no-store" }).catch(() => null);
  const marketsResult = marketsResponse?.ok ? await marketsResponse.json().catch(() => null) : null;
  const profileMarkets = (marketsResult?.markets ?? []).filter((market: { user?: { username?: string } }) => market.user?.username === username);
  const dmMarket = profileMarkets.find((market: { marketType: string }) => market.marketType === "dm");
  const groupMarket = profileMarkets.find((market: { marketType: string }) => market.marketType === "group");
  const tokenSymbol = profile?.displayName?.trim().split(/\s+/)[0]?.toUpperCase() ?? username.toUpperCase();
  const tokenName = `${profile?.displayName?.trim().split(/\s+/)[0] ?? username}'s time`;

  return (
    <main className="w-full p-4 sm:p-6">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <ProfileHeader username={username} name={profile?.displayName ?? username} imageSrc={profile?.avatar} bio={profile?.bio} contractAddress={profile?.token ?? undefined} xUsername={profile?.xConnected ? profile.xUsername ?? undefined : undefined} />
          <ProfileTradingChart username={username} />
          <ProfileOverview creatorId={profile?.id ?? ""} username={username} tokenMint={profile?.token ?? undefined} tokenName={tokenName} tokenSymbol={tokenSymbol} messagePrice={Number(dmMarket?.priceAmount ?? 0)} requiredMinutes={Number(groupMarket?.priceAmount ?? 0)} />
        </div>
        <div className="min-w-0 space-y-6">
          <ProfileTradingPanel username={username} token={profile?.token ?? undefined} />
          <ProfileReviews />
        </div>
      </div>
    </main>
  );
}
