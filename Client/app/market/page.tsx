"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, ChevronLeft, Eye, Pencil, Share2, X } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";

import { PriceSheet } from "@/components/create-market/price-sheet";
import {
    PRODUCTS,
    formatProductValue,
    type ProductDefinition,
    type ProductId,
} from "@/components/create-market/products";
import { PageSpinner } from "@/components/layout/page-spinner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useCurrentUser } from "@/hooks/users/use-current-user";

// Per-product text as typed (so "12." survives while editing); numbers are derived.
type Drafts = Record<ProductId, string>;
type Enabled = Record<ProductId, boolean>;

const MAX_INTEGER_DIGITS = 5;

const EMPTY_DRAFTS: Drafts = { dm: "", group: "", meet: "" };
const NONE_ENABLED: Enabled = { dm: false, group: false, meet: false };

// Keep only what the product accepts: whole minutes, or a USD amount with up to 2 decimals.
function sanitize(product: ProductDefinition, raw: string) {
    if (product.kind === "minutes") return raw.replace(/\D/g, "").slice(0, MAX_INTEGER_DIGITS);
    const cleaned = raw.replace(/[^0-9.]/g, "");
    const [whole = "", ...rest] = cleaned.split(".");
    const wholePart = whole.slice(0, MAX_INTEGER_DIGITS);
    return rest.length > 0 ? `${wholePart}.${rest.join("").slice(0, 2)}` : wholePart;
}

export default function CreateMarketPage() {
    const router = useRouter();
    const { ready, authenticated } = usePrivy();
    const currentUserQuery = useCurrentUser();

    const [enabled, setEnabled] = useState<Enabled>(NONE_ENABLED);
    const [drafts, setDrafts] = useState<Drafts>(EMPTY_DRAFTS);
    const [keypadFor, setKeypadFor] = useState<ProductId | null>(null);
    const [previewOpen, setPreviewOpen] = useState(false);
    const [published, setPublished] = useState(false);

    useEffect(() => {
        if (ready && !authenticated) {
            router.replace("/");
        }
    }, [authenticated, ready, router]);

    if (!ready || !authenticated) {
        return <PageSpinner label={ready ? "Redirecting" : "Loading"} />;
    }

    const user = currentUserQuery.data?.user;
    const valueOf = (id: ProductId) => Number(drafts[id]) || 0;
    const active = PRODUCTS.filter((p) => enabled[p.id]);
    const missing = active.filter((p) => valueOf(p.id) <= 0);
    const canPublish = active.length > 0 && missing.length === 0;

    const publishHint =
        active.length === 0
            ? "Turn on at least one product"
            : missing.length > 0
              ? `Set a ${missing[0].kind === "price" ? "price" : "minimum"} for ${missing[0].title}`
              : `${active.length} ${active.length === 1 ? "product" : "products"} ready`;

    const setDraft = (product: ProductDefinition, raw: string) =>
        setDrafts((prev) => ({ ...prev, [product.id]: sanitize(product, raw) }));

    const keypadProduct = keypadFor ? PRODUCTS.find((p) => p.id === keypadFor) : undefined;

    const preview = (
        <MarketPreview
            username={user?.username}
            avatar={user?.avatar}
            enabled={enabled}
            valueOf={valueOf}
        />
    );

    return (
        <main className="flex min-h-[calc(100dvh-var(--shell-header-height)-var(--shell-footer-height,0px))] flex-col">
            <div className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
                {/* Header */}
                <div className="flex items-start gap-3">
                    <Link
                        href="/home"
                        aria-label="Back to home"
                        className="-ml-1 mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full text-[#8B9099] transition-colors hover:bg-[#151518] hover:text-[#F5F7FA]"
                    >
                        <ChevronLeft className="size-5" />
                    </Link>
                    <div className="min-w-0">
                        <h1 className="text-xl font-semibold tracking-tight text-[#F5F7FA] sm:text-2xl">
                            Set up your market
                        </h1>
                        <p className="mt-1 text-sm text-[#8B9099]">
                            Choose how fans can spend time with you and set your rates. You can change
                            these anytime.
                        </p>
                    </div>
                </div>

                <div className="mt-6 grid gap-6 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
                    {/* LEFT: product builder */}
                    <section aria-label="Products" className="min-w-0 space-y-3">
                        {PRODUCTS.map((product) => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                isOn={enabled[product.id]}
                                draft={drafts[product.id]}
                                onToggle={(on) => setEnabled((prev) => ({ ...prev, [product.id]: on }))}
                                onDraftChange={(raw) => setDraft(product, raw)}
                                onPreset={(preset) => setDraft(product, String(preset))}
                                onOpenKeypad={() => setKeypadFor(product.id)}
                            />
                        ))}
                    </section>

                    {/* RIGHT: live preview + publish (desktop) */}
                    <aside className="hidden min-w-0 lg:block">
                        <div className="sticky top-[calc(var(--shell-header-height)+2rem)] space-y-3">
                            <p className="px-1 text-[11px] font-medium uppercase tracking-wider text-[#8B9099]">
                                Live preview
                            </p>
                            {preview}
                            <Button
                                type="button"
                                disabled={!canPublish}
                                onClick={() => setPublished(true)}
                                className="h-11 w-full text-sm font-semibold"
                            >
                                Publish market
                            </Button>
                            <p className="text-center text-[11px] text-[#8B9099]">{publishHint}</p>
                        </div>
                    </aside>
                </div>
            </div>

            {/* Phones/tablets: summary + publish pinned above the tab bar */}
            <div className="sticky bottom-(--shell-footer-height) z-30 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-xl sm:px-6 lg:hidden">
                <div className="mx-auto flex max-w-[1400px] items-center gap-3">
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-[#F5F7FA]">{publishHint}</p>
                        <button
                            type="button"
                            onClick={() => setPreviewOpen(true)}
                            className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-primary"
                        >
                            <Eye className="size-3.5" />
                            Preview
                        </button>
                    </div>
                    <Button
                        type="button"
                        disabled={!canPublish}
                        onClick={() => setPublished(true)}
                        className="h-11 shrink-0 px-5 text-sm font-semibold"
                    >
                        Publish
                    </Button>
                </div>
            </div>

            {keypadProduct ? (
                <PriceSheet
                    product={keypadProduct}
                    initialValue={valueOf(keypadProduct.id) || undefined}
                    onClose={() => setKeypadFor(null)}
                    onConfirm={(value) => {
                        setDraft(keypadProduct, String(value));
                        setKeypadFor(null);
                    }}
                />
            ) : null}

            {previewOpen ? (
                <Overlay onClose={() => setPreviewOpen(false)} label="Market preview">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-[#F5F7FA]">Preview</p>
                        <CloseButton onClick={() => setPreviewOpen(false)} />
                    </div>
                    <p className="mt-0.5 text-xs text-[#8B9099]">This is how fans will see your market.</p>
                    <div className="mt-4">{preview}</div>
                </Overlay>
            ) : null}

            {published ? (
                <Overlay onClose={() => router.push("/home")} label="Market published">
                    <PublishedContent username={user?.username} avatar={user?.avatar} />
                </Overlay>
            ) : null}
        </main>
    );
}

/* ---------- Product card ---------- */

function ProductCard({
    product,
    isOn,
    draft,
    onToggle,
    onDraftChange,
    onPreset,
    onOpenKeypad,
}: {
    product: ProductDefinition;
    isOn: boolean;
    draft: string;
    onToggle: (on: boolean) => void;
    onDraftChange: (raw: string) => void;
    onPreset: (preset: number) => void;
    onOpenKeypad: () => void;
}) {
    const Icon = product.icon;
    const value = Number(draft) || 0;
    const isPrice = product.kind === "price";
    const inputId = `rate-${product.id}`;

    return (
        <div
            className={`rounded-2xl border transition-colors ${
                isOn ? "border-primary/40 bg-[#0D0D0F]" : "border-border bg-[#0D0D0F] hover:border-[#383B42]"
            }`}
        >
            <div className="flex items-start gap-3 p-4 sm:p-5">
                <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        isOn ? "bg-primary/10 text-primary" : "bg-[#151518] text-[#8B9099]"
                    }`}
                >
                    <Icon className="size-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#F5F7FA]">{product.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#8B9099]">{product.description}</p>
                </div>
                <Switch checked={isOn} onCheckedChange={onToggle} label={`Offer ${product.title}`} />
            </div>

            {isOn ? (
                <div className="border-t border-border px-4 pb-4 pt-4 animate-in fade-in slide-in-from-top-1 duration-150 sm:px-5 sm:pb-5">
                    <label htmlFor={inputId} className="text-xs font-medium text-[#8B9099]">
                        {product.sheetTitle}
                    </label>

                    <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                        {/* Phones: tap opens the keypad sheet. sm+: type directly. */}
                        <button
                            type="button"
                            onClick={onOpenKeypad}
                            className={`flex h-12 w-full items-center justify-between rounded-xl border bg-[#151518] px-3.5 text-left transition-colors sm:hidden ${
                                value > 0 ? "border-border" : "border-primary/40"
                            }`}
                        >
                            <RateText product={product} value={value} placeholder={product.setLabel} />
                            <Pencil className="size-3.5 shrink-0 text-[#8B9099]" />
                        </button>

                        <div className="relative hidden sm:block sm:w-56">
                            {isPrice ? (
                                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8B9099]">
                                    $
                                </span>
                            ) : null}
                            <input
                                id={inputId}
                                type="text"
                                inputMode={isPrice ? "decimal" : "numeric"}
                                placeholder={isPrice ? "0.00" : "0"}
                                value={draft}
                                onChange={(e) => onDraftChange(e.target.value)}
                                className={`h-11 w-full rounded-xl border border-border bg-[#151518] pr-24 text-sm font-semibold tabular-nums text-[#F5F7FA] outline-none transition-colors placeholder:text-[#555A63] focus:border-primary/50 focus:ring-1 focus:ring-primary/30 ${
                                    isPrice ? "pl-7" : "pl-3.5"
                                }`}
                            />
                            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#8B9099]">
                                {isPrice ? `/ ${product.unit}` : "min required"}
                            </span>
                        </div>

                        <div className="flex gap-1.5">
                            {product.presets.map((preset) => {
                                const isSelected = value === preset;
                                return (
                                    <button
                                        key={preset}
                                        type="button"
                                        onClick={() => onPreset(preset)}
                                        className={`rounded-lg px-3 py-1.5 text-[11px] font-medium tabular-nums transition-colors active:scale-95 ${
                                            isSelected
                                                ? "bg-primary/15 text-primary"
                                                : "bg-[#1C1D21] text-[#8B9099] hover:bg-[#24262B] hover:text-[#F5F7FA]"
                                        }`}
                                    >
                                        {isPrice ? `$${preset}` : `${preset} min`}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    <p className="mt-2 text-[11px] text-[#8B9099]">{product.sheetDescription}</p>
                </div>
            ) : null}
        </div>
    );
}

function RateText({
    product,
    value,
    placeholder,
}: {
    product: ProductDefinition;
    value: number;
    placeholder?: string;
}) {
    if (value <= 0) {
        return <span className="text-sm font-medium text-primary">{placeholder ?? "Not set"}</span>;
    }
    const { amount, suffix } = formatProductValue(product, value);
    return (
        <span className="truncate text-xs text-[#8B9099]">
            <span className="text-sm font-semibold tabular-nums text-[#F5F7FA]">{amount}</span> {suffix}
        </span>
    );
}

/* ---------- Live preview (mirrors the creator page's buy panel) ---------- */

function MarketPreview({
    username,
    avatar,
    enabled,
    valueOf,
}: {
    username?: string;
    avatar?: string;
    enabled: Enabled;
    valueOf: (id: ProductId) => number;
}) {
    return (
        <div className="rounded-3xl surface-box p-5">
            <div className="flex items-center gap-3">
                <Avatar className="size-12 rounded-2xl border border-border">
                    <AvatarImage src={avatar || undefined} alt="" className="object-cover" />
                    <AvatarFallback className="rounded-2xl bg-primary/10 text-base font-bold text-primary">
                        {(username ?? "W").charAt(0).toUpperCase()}
                    </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-[#F5F7FA]">{username ?? "Your name"}</p>
                        <BadgeCheck className="size-4 shrink-0 text-primary" />
                    </div>
                    <p className="truncate text-xs text-[#8B9099]">@{username ?? "username"}</p>
                </div>
            </div>

            <p className="mt-5 text-[11px] font-medium uppercase tracking-wider text-[#8B9099]">Rate card</p>
            <ul className="mt-2 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-[#151518]">
                {PRODUCTS.map((product) => {
                    const Icon = product.icon;
                    const isOn = enabled[product.id];
                    const value = valueOf(product.id);
                    return (
                        <li
                            key={product.id}
                            className={`flex items-center gap-3 px-3.5 py-3 transition-opacity ${isOn ? "" : "opacity-45"}`}
                        >
                            <Icon className={`size-4 shrink-0 ${isOn ? "text-primary" : "text-[#8B9099]"}`} />
                            <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#F5F7FA]">
                                {product.title}
                            </span>
                            {!isOn ? (
                                <span className="text-[11px] text-[#8B9099]">Off</span>
                            ) : value > 0 ? (
                                <RateText product={product} value={value} />
                            ) : (
                                <span className="text-[11px] text-[#8B9099]">Not set</span>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

/* ---------- Overlays ---------- */

// Bottom sheet on phones, centered dialog from sm up (same pattern as PriceSheet).
function Overlay({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = previous;
        };
    }, [onClose]);

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm animate-in fade-in duration-150 sm:items-center sm:p-4"
            onPointerDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={label}
                className="w-full rounded-t-3xl border border-border bg-[#0D0D0F] px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 shadow-2xl animate-in slide-in-from-bottom-8 duration-200 sm:max-w-sm sm:rounded-3xl sm:pb-5 sm:zoom-in-95 sm:slide-in-from-bottom-0"
            >
                {children}
            </div>
        </div>,
        document.body,
    );
}

function CloseButton({ onClick }: { onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label="Close"
            className="flex size-8 items-center justify-center rounded-full text-[#8B9099] transition-colors hover:bg-[#151518] hover:text-[#F5F7FA]"
        >
            <X className="size-4" />
        </button>
    );
}

function PublishedContent({ username, avatar }: { username?: string; avatar?: string }) {
    const router = useRouter();
    const [shareNote, setShareNote] = useState("");
    const profilePath = username ? `/creator/${username}` : "/profile";

    const share = async () => {
        const url = `${window.location.origin}${profilePath}`;
        try {
            if (navigator.share) {
                await navigator.share({ title: "My WORTH", url });
                return;
            }
            await navigator.clipboard.writeText(url);
            setShareNote("Profile link copied");
        } catch {
            // Share sheet dismissed or clipboard blocked; nothing to do.
        }
    };

    return (
        <>
            <div className="flex justify-end">
                <CloseButton onClick={() => router.push("/home")} />
            </div>

            <div className="flex flex-col items-center pb-6 pt-2 text-center">
                <div className="relative">
                    <div className="absolute inset-0 -z-10 rounded-full bg-primary/25 blur-3xl" />
                    <Avatar className="size-20 rounded-3xl border-4 border-primary/30">
                        <AvatarImage src={avatar || undefined} alt="" className="object-cover" />
                        <AvatarFallback className="rounded-3xl bg-primary/10 text-2xl font-bold text-primary">
                            {(username ?? "W").charAt(0).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                </div>
                {username ? (
                    <span className="mt-4 rounded-full border border-border bg-[#151518] px-3 py-1 text-xs font-medium text-[#8B9099]">
                        @{username}
                    </span>
                ) : null}
                <h2 className="mt-4 text-xl font-semibold tracking-tight text-[#F5F7FA]">You are all set!</h2>
                <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-[#8B9099]">
                    Friends and fans can now buy, trade, and book your time.
                </p>
            </div>

            <div className="space-y-2.5">
                <Link href={profilePath} className={buttonVariants({ className: "h-11 w-full text-sm font-semibold" })}>
                    View your profile on market
                </Link>
                <Button type="button" variant="outline" onClick={share} className="h-11 w-full text-sm">
                    <Share2 className="mr-1.5 size-4" />
                    {shareNote || "Share your profile"}
                </Button>
            </div>
        </>
    );
}
