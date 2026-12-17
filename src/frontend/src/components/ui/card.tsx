import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <article
      className={cn(
        "rounded-2xl bg-white border border-slate-200/85 text-slate-900",
        "shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_-12px_rgba(15,23,42,0.07)]",
        "dark:bg-[#111726] dark:border-slate-800/85 dark:text-slate-100",
        "dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),0_12px_28px_-12px_rgba(0,0,0,0.55)]",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-3",
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn(
        "inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.015em] text-slate-900 dark:text-slate-100 [&_svg]:size-4.5 [&_svg]:text-indigo-600 dark:[&_svg]:text-indigo-400 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        "text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-400",
        className,
      )}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 pb-5", className)} {...props} />;
}

export function InsetPanel({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl bg-slate-50/90 border border-slate-200/80 p-4 dark:bg-slate-900/65 dark:border-slate-800/85",
        className,
      )}
      {...props}
    />
  );
}

export type TileTone =
  "indigo" | "sky" | "emerald" | "amber" | "rose" | "slate";

const tileTones: Record<TileTone, string> = {
  indigo:
    "bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-500/15 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/25",
  sky: "bg-sky-50 text-sky-600 ring-1 ring-inset ring-sky-500/15 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25",
  emerald:
    "bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-500/15 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25",
  amber:
    "bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25",
  rose: "bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-500/15 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25",
  slate:
    "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
};

export function IconTile({
  tone = "indigo",
  size = "md",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  tone?: TileTone;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span
      className={cn(
        "inline-grid place-items-center shrink-0 transition-transform duration-150",
        size === "sm" && "size-8 rounded-lg [&_svg]:size-4",
        size === "md" && "size-10 rounded-xl [&_svg]:size-4.5",
        size === "lg" && "size-11 rounded-xl [&_svg]:size-5",
        tileTones[tone],
        className,
      )}
      {...props}
    />
  );
}
