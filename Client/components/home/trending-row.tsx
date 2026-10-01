import type { ReactNode } from "react";

type TrendingRowProps = {
    title: string;
    subtitle?: string;
    icon?: ReactNode;
    children: ReactNode;
};

// Horizontally scrolling, snap-aligned row of cards.
export function TrendingRow({ title, subtitle, icon, children }: TrendingRowProps) {
    return (
        <section className="min-w-0">
            <div className="flex items-center gap-2.5">
                {icon}
                <div>
                    <h2 className="text-base font-semibold tracking-tight text-[#F5F7FA]">
                        {title}
                    </h2>
                    {subtitle ? <p className="text-xs text-[#8B9099]">{subtitle}</p> : null}
                </div>
            </div>

            <div className="-mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden [&>*]:snap-start">
                {children}
            </div>
        </section>
    );
}
