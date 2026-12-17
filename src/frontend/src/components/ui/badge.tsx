import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export type BadgeVariant =
  "indigo" | "success" | "warning" | "sky" | "rose" | "neutral";

const badgeStyles: Record<BadgeVariant, string> = {
  indigo:
    "bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/30",
  success:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30",
  warning:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30",
  sky: "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/30",
  rose: "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30",
  neutral:
    "bg-slate-100 text-slate-600 ring-slate-500/15 dark:bg-slate-800/90 dark:text-slate-300 dark:ring-slate-700",
};

export function Badge({
  variant = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap tabular-nums",
        badgeStyles[variant],
        className,
      )}
      {...props}
    />
  );
}

export function Kbd({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        "inline-flex items-center justify-center rounded-md border border-slate-200/90 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none text-slate-500 shadow-[0_1px_0_rgba(15,23,42,0.06)] dark:border-slate-700/85 dark:bg-slate-800/90 dark:text-slate-400 dark:shadow-none",
        className,
      )}
      {...props}
    />
  );
}
