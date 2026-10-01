"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Pencil, Plus, Share2, X } from "lucide-react";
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
import { useCurrentUser } from "@/hooks/users/use-current-user";

type Step =
    | { kind: "select" }
    | { kind: "price"; index: number }
    | { kind: "review" }
    | { kind: "done" };

type Values = Partial<Record<ProductId, number>>;

export default function CreateMarketPage() {
    const router = useRouter();
    const { ready, authenticated } = usePrivy();
    const currentUserQuery = useCurrentUser();

    const [step, setStep] = useState<Step>({ kind: "select" });
    const [selected, setSelected] = useState<ProductId[]>([]);
    const [values, setValues] = useState<Values>({});
    const [editing, setEditing] = useState<ProductId | null>(null);

    useEffect(() => {
        if (ready && !authenticated) {
            router.replace("/");
        }
    }, [authenticated, ready, router]);

    // Always keep the chosen products in the canonical DM → Group → Meet order.
    const chosen = PRODUCTS.filter((p) => selected.includes(p.id));

    const toggle = (id: ProductId) =>
        setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

    const goBack = () => {
        if (step.kind === "select") router.push("/home");
        else if (step.kind === "price")
            setStep(step.index === 0 ? { kind: "select" } : { kind: "price", index: step.index - 1 });
        else if (step.kind === "review") setStep({ kind: "price", index: chosen.length - 1 });
    };

    if (!ready || !authenticated) {
        return <PageSpinner label={ready ? "Redirecting" : "Loading"} />;
    }

    const editingProduct = editing ? PRODUCTS.find((p) => p.id === editing) : undefined;

    return (
        <main>
            {/* Fill the space between the app header and the phone tab bar so the
                action buttons sit at the bottom of the screen. */}
            <div className="mx-auto flex min-h-[calc(100dvh-var(--shell-header-height)-var(--shell-footer-height,0px))] max-w-xl flex-col px-4 sm:px-6">
                {step.kind !== "done" ? (
                    <div className="flex items-center gap-2 pt-4 sm:pt-6">
                        <button
                            type="button"
                            onClick={goBack}
                            aria-label="Back"
                            className="-ml-2 flex size-9 items-center justify-center rounded-full text-[#8B9099] transition-colors hover:bg-[#151518] hover:text-[#F5F7FA]"
                        >
                            <ChevronLeft className="size-5" />
                        </button>
                        <p className="text-xs text-[#8B9099]">
                            {step.kind === "select"
                                ? "Step 1 of 3"
                                : step.kind === "price"
                                  ? "Step 2 of 3"
                                  : "Step 3 of 3"}
                        </p>
                    </div>
                ) : null}

                {step.kind === "select" ? (
                    <SelectStep
                        selected={selected}
                        onToggle={toggle}
                        onConfirm={() => setStep({ kind: "price", index: 0 })}
                    />
                ) : null}

                {step.kind === "price" && chosen[step.index] ? (
                    <PriceStep
                        products={chosen}
                        index={step.index}
                        values={values}
                        onSet={(id) => setEditing(id)}
                        onPrevious={goBack}
                        onNext={() =>
                            setStep(
                                step.index < chosen.length - 1
                                    ? { kind: "price", index: step.index + 1 }
                                    : { kind: "review" },
                            )
                        }
                    />
                ) : null}

                {step.kind === "review" ? (
                    <ReviewStep
                        products={chosen}
                        values={values}
                        onEdit={(id) => setEditing(id)}
                        onAddMore={() => setStep({ kind: "select" })}
                        onConfirm={() => setStep({ kind: "done" })}
                    />
                ) : null}

                {step.kind === "done" ? (
                    <DoneStep
                        username={currentUserQuery.data?.user?.username}
                        avatar={currentUserQuery.data?.user?.avatar}
                    />
                ) : null}
            </div>

            {editingProduct ? (
                <PriceSheet
                    product={editingProduct}
                    initialValue={values[editingProduct.id]}
                    onClose={() => setEditing(null)}
                    onConfirm={(value) => {
                        setValues((prev) => ({ ...prev, [editingProduct.id]: value }));
                        setEditing(null);
                    }}
                />
            ) : null}
        </main>
    );
}

/* ---------- Shared bits ---------- */

function StepTitle({ children }: { children: React.ReactNode }) {
    return (
        <h1 className="mt-3 text-xl font-semibold tracking-tight text-[#F5F7FA] sm:text-2xl">
            {children}
        </h1>
    );
}

// Action bar pinned to the bottom of the screen (above the phone tab bar).
function StepActions({ children }: { children: React.ReactNode }) {
    return (
        <div className="sticky bottom-(--shell-footer-height) -mx-4 mt-auto border-t border-border bg-background/95 px-4 py-4 backdrop-blur-xl sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-8 sm:backdrop-blur-none">
            {children}
        </div>
    );
}

function ProductIcon({ product, active = true }: { product: ProductDefinition; active?: boolean }) {
    const Icon = product.icon;
    return (
        <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                active ? "bg-primary/10 text-primary" : "bg-[#151518] text-[#8B9099]"
            }`}
        >
            <Icon className="size-[18px]" />
        </div>
    );
}

function ValueLabel({ product, value }: { product: ProductDefinition; value: number }) {
    const { amount, suffix } = formatProductValue(product, value);
    return (
        <p className="truncate text-xs text-[#8B9099]">
            <span className="text-sm font-semibold text-primary">{amount}</span> {suffix}
        </p>
    );
}

/* ---------- Step 1: choose products ---------- */

function SelectStep({
    selected,
    onToggle,
    onConfirm,
}: {
    selected: ProductId[];
    onToggle: (id: ProductId) => void;
    onConfirm: () => void;
}) {
    return (
        <>
            <StepTitle>Select which products you want to activate</StepTitle>
            <p className="mt-1 text-sm text-[#8B9099]">
                Choose how fans can spend time with you. You can change these later.
            </p>

            <div className="mt-6 space-y-2.5" role="group" aria-label="Products">
                {PRODUCTS.map((product) => {
                    const isOn = selected.includes(product.id);
                    return (
                        <button
                            key={product.id}
                            type="button"
                            role="checkbox"
                            aria-checked={isOn}
                            onClick={() => onToggle(product.id)}
                            className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors sm:p-4 ${
                                isOn
                                    ? "border-primary/50 bg-primary/5"
                                    : "border-border bg-[#0D0D0F] hover:border-[#383B42]"
                            }`}
                        >
                            <ProductIcon product={product} active={isOn} />
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-[#F5F7FA]">{product.title}</p>
                                <p className="mt-0.5 line-clamp-2 text-xs text-[#8B9099]">
                                    {product.description}
                                </p>
                            </div>
                            <span
                                className={`flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                    isOn ? "border-primary bg-primary text-primary-foreground" : "border-[#383B42]"
                                }`}
                            >
                                {isOn ? <Check className="size-3" strokeWidth={3} /> : null}
                            </span>
                        </button>
                    );
                })}
            </div>

            <StepActions>
                <Button
                    type="button"
                    onClick={onConfirm}
                    disabled={selected.length === 0}
                    className="h-11 w-full text-sm font-semibold"
                >
                    Confirm
                </Button>
            </StepActions>
        </>
    );
}

/* ---------- Step 2: price each product ---------- */

function PriceStep({
    products,
    index,
    values,
    onSet,
    onPrevious,
    onNext,
}: {
    products: ProductDefinition[];
    index: number;
    values: Values;
    onSet: (id: ProductId) => void;
    onPrevious: () => void;
    onNext: () => void;
}) {
    const product = products[index];
    const value = values[product.id];

    return (
        <>
            <StepTitle>Choose the price</StepTitle>

            {/* Progress: one node per chosen product */}
            <ol className="mt-5 flex items-center" aria-label="Pricing progress">
                {products.map((p, i) => {
                    const Icon = p.icon;
                    const isDone = values[p.id] !== undefined && i !== index;
                    const isCurrent = i === index;
                    return (
                        <Fragment key={p.id}>
                            {i > 0 ? (
                                <li
                                    aria-hidden="true"
                                    className={`h-px flex-1 ${i <= index ? "bg-primary/50" : "bg-border"}`}
                                />
                            ) : null}
                            <li
                                aria-current={isCurrent ? "step" : undefined}
                                aria-label={p.title}
                                className={`flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                    isCurrent
                                        ? "border-primary bg-primary/15 text-primary"
                                        : isDone
                                          ? "border-primary/40 bg-primary/10 text-primary"
                                          : "border-border bg-[#0D0D0F] text-[#8B9099]"
                                }`}
                            >
                                <Icon className="size-4" />
                            </li>
                        </Fragment>
                    );
                })}
            </ol>

            <section className="mt-6 rounded-2xl border border-border bg-[#0D0D0F] p-4 sm:p-5">
                <ProductIcon product={product} />
                <h2 className="mt-3 text-sm font-semibold text-[#F5F7FA]">{product.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#8B9099]">{product.description}</p>

                {value !== undefined ? (
                    <button
                        type="button"
                        onClick={() => onSet(product.id)}
                        className="mt-4 flex w-full items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-3 text-left transition-colors hover:border-primary/50"
                    >
                        <ValueLabel product={product} value={value} />
                        <Pencil className="size-3.5 shrink-0 text-primary" aria-label="Edit" />
                    </button>
                ) : (
                    <Button
                        type="button"
                        onClick={() => onSet(product.id)}
                        className="mt-4 h-10 w-full text-sm font-semibold"
                    >
                        {product.setLabel}
                    </Button>
                )}
            </section>

            <StepActions>
                <div className="grid grid-cols-2 gap-3">
                    <Button type="button" variant="outline" onClick={onPrevious} className="h-11 text-sm">
                        <ChevronLeft className="mr-1 size-4" />
                        Previous
                    </Button>
                    <Button
                        type="button"
                        onClick={onNext}
                        disabled={value === undefined}
                        className="h-11 text-sm font-semibold"
                    >
                        Next
                        <ChevronRight className="ml-1 size-4" />
                    </Button>
                </div>
            </StepActions>
        </>
    );
}

/* ---------- Step 3: review ---------- */

function ReviewStep({
    products,
    values,
    onEdit,
    onAddMore,
    onConfirm,
}: {
    products: ProductDefinition[];
    values: Values;
    onEdit: (id: ProductId) => void;
    onAddMore: () => void;
    onConfirm: () => void;
}) {
    const canAddMore = products.length < PRODUCTS.length;

    return (
        <>
            <StepTitle>Confirm your product rates</StepTitle>
            <p className="mt-1 text-sm text-[#8B9099]">Tap a product to change its rate.</p>

            <ul className="mt-6 space-y-2.5">
                {products.map((product) => {
                    const value = values[product.id];
                    return (
                        <li key={product.id}>
                            <button
                                type="button"
                                onClick={() => onEdit(product.id)}
                                aria-label={`Edit ${product.title}`}
                                className="flex w-full items-center gap-3 rounded-2xl border border-border bg-[#0D0D0F] p-3 text-left transition-colors hover:border-[#383B42] sm:p-4"
                            >
                                <ProductIcon product={product} />
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium text-[#F5F7FA]">{product.title}</p>
                                    {value !== undefined ? <ValueLabel product={product} value={value} /> : null}
                                </div>
                                <Pencil className="size-4 shrink-0 text-[#8B9099]" />
                            </button>
                        </li>
                    );
                })}
            </ul>

            {canAddMore ? (
                <button
                    type="button"
                    onClick={onAddMore}
                    className="mx-auto mt-5 flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
                >
                    <Plus className="size-4" />
                    Add more products
                </button>
            ) : null}

            <StepActions>
                <Button type="button" onClick={onConfirm} className="h-11 w-full text-sm font-semibold">
                    Confirm
                </Button>
            </StepActions>
        </>
    );
}

/* ---------- Done ---------- */

function DoneStep({ username, avatar }: { username?: string; avatar?: string }) {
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
        <div className="flex flex-1 flex-col">
            <div className="flex justify-end pt-4 sm:pt-6">
                <Link
                    href="/home"
                    aria-label="Close"
                    className="flex size-9 items-center justify-center rounded-full text-[#8B9099] transition-colors hover:bg-[#151518] hover:text-[#F5F7FA]"
                >
                    <X className="size-5" />
                </Link>
            </div>

            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
                <div className="relative">
                    <div className="absolute inset-0 -z-10 rounded-full bg-primary/25 blur-3xl" />
                    <Avatar className="size-24 rounded-3xl border-4 border-primary/30 sm:size-28">
                        <AvatarImage src={avatar} alt="" className="object-cover" />
                        <AvatarFallback className="rounded-3xl bg-primary/10 text-3xl font-bold text-primary">
                            {(username ?? "W").charAt(0).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                </div>
                {username ? (
                    <span className="mt-4 rounded-full border border-border bg-[#151518] px-3 py-1 text-xs font-medium text-[#8B9099]">
                        @{username}
                    </span>
                ) : null}
                <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#F5F7FA] sm:text-3xl">
                    You are all set!
                </h1>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#8B9099]">
                    Friends and fans can now buy, trade, and book your time.
                </p>
            </div>

            <StepActions>
                <div className="space-y-2.5">
                    <Link href={profilePath} className={buttonVariants({ className: "h-11 w-full text-sm font-semibold" })}>
                        View your profile on market
                    </Link>
                    <Button type="button" variant="outline" onClick={share} className="h-11 w-full text-sm">
                        <Share2 className="mr-1.5 size-4" />
                        {shareNote || "Share your profile"}
                    </Button>
                </div>
            </StepActions>
        </div>
    );
}
