"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
    AlertTriangle,
    ArrowDownToLine,
    ArrowUpFromLine,
    Check,
    Copy,
    KeyRound,
    Lock,
    type LucideIcon,
} from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { useExportWallet } from "@privy-io/react-auth/solana";

import { PageSpinner } from "@/components/layout/page-spinner";
import { Button } from "@/components/ui/button";

type SettingsTab = "deposit" | "withdraw" | "private-key";

const tabs: { id: SettingsTab; label: string; icon: LucideIcon }[] = [
    { id: "deposit", label: "Deposit", icon: ArrowDownToLine },
    { id: "withdraw", label: "Withdraw", icon: ArrowUpFromLine },
    { id: "private-key", label: "Private key", icon: KeyRound },
];

// Base58, 32–44 chars: the shape of a Solana public key.
const SOLANA_ADDRESS_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

// Withdrawals stay disabled until a Solana network/RPC is configured for sending.
const WITHDRAWALS_ENABLED = false;

export default function SettingsPage() {
    const router = useRouter();
    const { ready, authenticated, user } = usePrivy();
    const [activeTab, setActiveTab] = useState<SettingsTab>("deposit");

    useEffect(() => {
        if (ready && !authenticated) {
            router.replace("/");
        }
    }, [authenticated, ready, router]);

    if (!ready || !authenticated) {
        return <PageSpinner label={ready ? "Redirecting" : "Loading"} />;
    }

    const solanaWallet = user?.linkedAccounts.find(
        (account) => account.type === "wallet" && account.chainType === "solana",
    );
    const walletAddress =
        solanaWallet && "address" in solanaWallet ? (solanaWallet.address as string) : null;
    const isEmbeddedWallet =
        solanaWallet !== undefined &&
        "walletClientType" in solanaWallet &&
        solanaWallet.walletClientType === "privy";

    return (
        <main>
            <div className="mx-auto max-w-3xl px-4 pb-8 sm:px-6 lg:px-10">
                <div
                    role="tablist"
                    aria-label="Wallet settings"
                    className="-mx-4 flex gap-6 overflow-x-auto border-b border-border px-4 [scrollbar-width:none] sm:-mx-6 sm:gap-8 sm:px-6 lg:-mx-10 lg:px-10 [&::-webkit-scrollbar]:hidden"
                >
                    {tabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setActiveTab(tab.id)}
                                className={`relative flex shrink-0 items-center gap-2 whitespace-nowrap py-3.5 text-sm font-medium transition-colors ${
                                    isActive ? "text-[#F5F7FA]" : "text-[#8B9099] hover:text-[#F5F7FA]"
                                }`}
                            >
                                <Icon className="size-4" />
                                {tab.label}
                                {isActive ? (
                                    <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
                                ) : null}
                            </button>
                        );
                    })}
                </div>

                <div className="mt-6">
                    {!walletAddress ? (
                        <NoWallet />
                    ) : activeTab === "deposit" ? (
                        <DepositPanel address={walletAddress} />
                    ) : activeTab === "withdraw" ? (
                        <WithdrawPanel fromAddress={walletAddress} />
                    ) : (
                        <PrivateKeyPanel address={walletAddress} canExport={isEmbeddedWallet} />
                    )}
                </div>
            </div>
        </main>
    );
}

function Panel({
    title,
    description,
    children,
}: {
    title: string;
    description: string;
    children: React.ReactNode;
}) {
    return (
        <section className="rounded-2xl border border-border bg-[#0D0D0F] p-4 sm:p-6">
            <h2 className="text-base font-semibold text-[#F5F7FA]">{title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#8B9099]">{description}</p>
            <div className="mt-5">{children}</div>
        </section>
    );
}

function Notice({
    tone,
    children,
}: {
    tone: "info" | "warning";
    children: React.ReactNode;
}) {
    const Icon = tone === "warning" ? AlertTriangle : Lock;
    return (
        <div
            className={`flex gap-2.5 rounded-xl border p-3 text-xs leading-relaxed ${
                tone === "warning"
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
                    : "border-border bg-[#121316] text-[#8B9099]"
            }`}
        >
            <Icon className="mt-0.5 size-3.5 shrink-0" />
            <div>{children}</div>
        </div>
    );
}

function NoWallet() {
    return (
        <Panel
            title="No Solana wallet yet"
            description="Your WORTH wallet is created when you finish setting up your profile."
        >
            <Notice tone="info">
                Complete your profile to get a Solana wallet for deposits and withdrawals.
            </Notice>
        </Panel>
    );
}

function DepositPanel({ address }: { address: string }) {
    const [copied, setCopied] = useState(false);

    const copyAddress = async () => {
        try {
            await navigator.clipboard.writeText(address);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Clipboard can be blocked (e.g. insecure context); the address stays selectable.
        }
    };

    return (
        <Panel
            title="Deposit SOL"
            description="Send SOL to your WORTH wallet address below to fund your account."
        >
            <label className="block text-xs font-medium text-[#F5F7FA]">Your wallet address</label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <p className="min-w-0 flex-1 select-all break-all rounded-xl border border-border bg-[#121316] px-3.5 py-3 font-mono text-xs text-[#F5F7FA]">
                    {address}
                </p>
                <Button type="button" variant="outline" onClick={copyAddress} className="h-auto shrink-0 py-3">
                    {copied ? (
                        <>
                            <Check className="mr-1.5 size-4 text-[#22C55E]" />
                            Copied
                        </>
                    ) : (
                        <>
                            <Copy className="mr-1.5 size-4" />
                            Copy address
                        </>
                    )}
                </Button>
            </div>

            <div className="mt-5">
                <Notice tone="warning">
                    Only send <span className="font-semibold">SOL on the Solana network</span> to this
                    address. Other assets or networks may be lost permanently.
                </Notice>
            </div>
        </Panel>
    );
}

function WithdrawPanel({ fromAddress }: { fromAddress: string }) {
    const [recipient, setRecipient] = useState("");
    const [amount, setAmount] = useState("");

    const trimmedRecipient = recipient.trim();
    const numericAmount = Number(amount);
    const recipientError =
        trimmedRecipient === ""
            ? null
            : !SOLANA_ADDRESS_PATTERN.test(trimmedRecipient)
              ? "Enter a valid Solana address."
              : trimmedRecipient === fromAddress
                ? "This is your own wallet address."
                : null;
    const amountError = amount !== "" && !(numericAmount > 0) ? "Enter an amount above 0." : null;
    const isValid =
        trimmedRecipient !== "" && amount !== "" && recipientError === null && amountError === null;

    return (
        <Panel
            title="Withdraw SOL"
            description="Send SOL from your WORTH wallet to another Solana address."
        >
            <form
                onSubmit={(e) => e.preventDefault()}
                className="space-y-4"
                noValidate
            >
                <div>
                    <label htmlFor="withdraw-recipient" className="block text-xs font-medium text-[#F5F7FA]">
                        Recipient address
                    </label>
                    <input
                        id="withdraw-recipient"
                        type="text"
                        value={recipient}
                        onChange={(e) => setRecipient(e.target.value)}
                        placeholder="Solana wallet address"
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={recipientError !== null}
                        aria-describedby={recipientError ? "withdraw-recipient-error" : undefined}
                        className="mt-1.5 h-11 w-full rounded-xl border border-border bg-[#121316] px-3.5 font-mono text-xs text-[#F5F7FA] placeholder-[#8B9099] outline-none transition-colors focus:border-primary/40 focus:ring-1 focus:ring-primary/30 aria-invalid:border-[#EF4444]/60"
                    />
                    {recipientError ? (
                        <p id="withdraw-recipient-error" className="mt-1.5 text-[11px] text-[#EF4444]">
                            {recipientError}
                        </p>
                    ) : null}
                </div>

                <div>
                    <label htmlFor="withdraw-amount" className="block text-xs font-medium text-[#F5F7FA]">
                        Amount
                    </label>
                    <div className="relative mt-1.5">
                        <input
                            id="withdraw-amount"
                            type="text"
                            inputMode="decimal"
                            value={amount}
                            onChange={(e) => {
                                // Digits and a single decimal point, max 9 decimals (lamports).
                                const [whole, ...rest] = e.target.value.replace(/[^0-9.]/g, "").split(".");
                                setAmount(rest.length ? `${whole}.${rest.join("").slice(0, 9)}` : whole);
                            }}
                            placeholder="0.00"
                            aria-invalid={amountError !== null}
                            aria-describedby={amountError ? "withdraw-amount-error" : undefined}
                            className="h-11 w-full rounded-xl border border-border bg-[#121316] pl-3.5 pr-14 text-sm font-semibold tabular-nums text-[#F5F7FA] placeholder-[#8B9099] outline-none transition-colors focus:border-primary/40 focus:ring-1 focus:ring-primary/30 aria-invalid:border-[#EF4444]/60"
                        />
                        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-[#8B9099]">
                            SOL
                        </span>
                    </div>
                    {amountError ? (
                        <p id="withdraw-amount-error" className="mt-1.5 text-[11px] text-[#EF4444]">
                            {amountError}
                        </p>
                    ) : null}
                </div>

                {!WITHDRAWALS_ENABLED ? (
                    <Notice tone="info">
                        Withdrawals are coming soon. You can still move funds by exporting your private
                        key into another Solana wallet.
                    </Notice>
                ) : null}

                <Button
                    type="submit"
                    className="h-11 w-full text-sm font-semibold"
                    disabled={!WITHDRAWALS_ENABLED || !isValid}
                >
                    Withdraw
                </Button>
            </form>
        </Panel>
    );
}

function PrivateKeyPanel({ address, canExport }: { address: string; canExport: boolean }) {
    const { exportWallet } = useExportWallet();
    const [isExporting, setIsExporting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleExport = async () => {
        setError(null);
        setIsExporting(true);
        try {
            // Privy shows the key in its own isolated iframe; this app never sees it.
            await exportWallet({ address });
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Could not open the export window.");
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <Panel
            title="Export private key"
            description="Reveal your wallet's private key to import it into another Solana wallet like Phantom or Backpack."
        >
            <Notice tone="warning">
                <p className="font-semibold">Never share your private key.</p>
                <p className="mt-1">
                    Anyone with it has full control of your wallet and funds. WORTH will never ask for
                    it. Only reveal it on a private screen.
                </p>
            </Notice>

            {canExport ? (
                <Button
                    type="button"
                    onClick={handleExport}
                    disabled={isExporting}
                    className="mt-5 h-11 w-full text-sm font-semibold sm:w-auto sm:px-6"
                >
                    <KeyRound className="mr-1.5 size-4" />
                    {isExporting ? "Opening secure window…" : "Reveal private key"}
                </Button>
            ) : (
                <p className="mt-5 text-xs text-[#8B9099]">
                    This wallet is managed outside WORTH, so its key can only be exported from the
                    wallet app itself.
                </p>
            )}

            {error ? <p className="mt-3 text-xs text-[#EF4444]">{error}</p> : null}
        </Panel>
    );
}
