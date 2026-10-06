"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Delete, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ProductDefinition } from "./products";

const MAX_INTEGER_DIGITS = 5;
const MAX_DECIMALS = 2;

type PriceSheetProps = {
    product: ProductDefinition;
    initialValue?: number;
    onConfirm: (value: number) => void;
    onClose: () => void;
};

// Keypad sheet for entering a price (USD) or a minutes requirement.
// Bottom sheet on phones, centered dialog from sm up. Also accepts the
// physical keyboard: digits, ".", Backspace, Enter, Escape.
export function PriceSheet({ product, initialValue, onConfirm, onClose }: PriceSheetProps) {
    const allowDecimal = product.kind === "price";
    const [input, setInput] = useState(initialValue ? String(initialValue) : "");
    const value = Number(input) || 0;

    const press = useCallback(
        (key: string) => {
            setInput((current) => {
                if (key === "backspace") return current.slice(0, -1);
                if (key === ".") {
                    if (!allowDecimal || current.includes(".")) return current;
                    return current === "" ? "0." : `${current}.`;
                }
                const [whole, decimals] = current.split(".");
                if (decimals !== undefined) {
                    return decimals.length >= MAX_DECIMALS ? current : `${current}${key}`;
                }
                if (whole === "0") return key; // replace a lone leading zero
                return whole.length >= MAX_INTEGER_DIGITS ? current : `${current}${key}`;
            });
        },
        [allowDecimal],
    );

    const confirm = useCallback(() => {
        if (value > 0) onConfirm(value);
    }, [onConfirm, value]);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            else if (e.key === "Enter") confirm();
            else if (e.key === "Backspace") press("backspace");
            else if (e.key === "." || e.key === ",") press(".");
            else if (/^[0-9]$/.test(e.key)) press(e.key);
            else return;
            e.preventDefault();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [confirm, onClose, press]);

    // Lock page scroll while open.
    useEffect(() => {
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = previous;
        };
    }, []);

    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "backspace"];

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
                aria-labelledby="price-sheet-title"
                className="w-full rounded-t-3xl border border-border bg-[#0D0D0F] px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 shadow-2xl animate-in slide-in-from-bottom-8 duration-200 sm:max-w-sm sm:rounded-3xl sm:pb-5 sm:zoom-in-95 sm:slide-in-from-bottom-0"
            >
                <div className="relative flex items-center justify-center">
                    <h2 id="price-sheet-title" className="text-sm font-semibold text-[#F5F7FA]">
                        {product.title}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="absolute right-0 flex size-8 items-center justify-center rounded-full text-[#8B9099] transition-colors hover:bg-[#151518] hover:text-[#F5F7FA]"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <p className="mt-4 text-sm font-semibold text-[#F5F7FA]">{product.sheetTitle}</p>
                <p className="mt-0.5 text-xs text-[#8B9099]">{product.sheetDescription}</p>

                {/* Amount display */}
                <div className="flex h-32 flex-col items-center justify-center sm:h-36" aria-live="polite">
                    <p className="flex items-baseline gap-1 font-semibold tabular-nums">
                        {product.kind === "price" ? (
                            <span className="text-3xl text-primary/50">$</span>
                        ) : null}
                        <span className={`text-5xl ${value > 0 ? "text-primary" : "text-[#F5F7FA]"}`}>
                            {input || "0"}
                        </span>
                        {product.kind === "minutes" ? (
                            <span className="text-3xl text-primary/50">min</span>
                        ) : null}
                    </p>
                    {product.kind === "price" ? (
                        <p className="mt-1 text-xs text-[#8B9099]">per {product.unit}</p>
                    ) : null}
                </div>

                {/* Presets until a value is entered, then Confirm */}
                <div className="h-11">
                    {value > 0 ? (
                        <Button type="button" onClick={confirm} className="h-11 w-full text-sm font-semibold">
                            Confirm
                        </Button>
                    ) : (
                        <div className="grid h-full grid-cols-3 gap-2">
                            {product.presets.map((preset) => (
                                <button
                                    key={preset}
                                    type="button"
                                    onClick={() => setInput(String(preset))}
                                    className="rounded-xl border border-border bg-[#121316] text-xs font-medium text-[#F5F7FA] transition-colors hover:border-primary/40"
                                >
                                    {product.kind === "price" ? `$${preset}` : `${preset} min`}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Keypad */}
                <div className="mt-3 grid grid-cols-3 gap-1">
                    {keys.map((key) => {
                        const disabled = key === "." && !allowDecimal;
                        return (
                            <button
                                key={key}
                                type="button"
                                disabled={disabled}
                                onClick={() => press(key)}
                                aria-label={key === "backspace" ? "Delete" : key === "." ? "Decimal point" : key}
                                className="flex h-12 items-center justify-center rounded-xl text-xl font-medium text-[#F5F7FA] transition-colors hover:bg-[#151518] active:bg-[#1C1D21] disabled:invisible"
                            >
                                {key === "backspace" ? <Delete className="size-5 text-[#8B9099]" /> : key}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>,
        document.body,
    );
}
