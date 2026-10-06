"use client";

type SwitchProps = {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    label: string;
    disabled?: boolean;
    size?: "sm" | "default";
};

export function Switch({ checked, onCheckedChange, label, disabled, size = "default" }: SwitchProps) {
    const track = size === "sm" ? "h-5 w-9" : "h-6 w-11";
    const thumb = size === "sm" ? "size-4" : "size-5";
    const travel = size === "sm" ? "translate-x-4" : "translate-x-5";

    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onCheckedChange(!checked)}
            className={`relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-40 ${track} ${
                checked ? "bg-primary" : "bg-[#2A2C31]"
            }`}
        >
            <span
                className={`rounded-full bg-white shadow transition-transform ${thumb} ${
                    checked ? travel : "translate-x-0"
                }`}
            />
        </button>
    );
}
