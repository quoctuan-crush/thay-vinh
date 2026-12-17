import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

type ButtonVariant =
  "primary" | "secondary" | "soft" | "danger" | "dangerSoft" | "ghost" | "link";

type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon" | "iconSm";

// Exclude React's untyped RDFa attribute from the button's public props.
interface ButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "inlist"
> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-indigo-600 text-white border border-indigo-600/90 hover:bg-indigo-500 hover:border-indigo-500 active:bg-indigo-700 shadow-[0_1px_2px_rgba(79,70,229,0.28),inset_0_1px_0_rgba(255,255,255,0.18)] dark:bg-indigo-500 dark:border-indigo-400/40 dark:hover:bg-indigo-400 dark:text-white",
  secondary:
    "bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 active:bg-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:bg-slate-900/85 dark:text-slate-200 dark:border-slate-700/80 dark:hover:bg-slate-800 dark:hover:text-white dark:hover:border-slate-600",
  soft: "bg-indigo-50/90 text-indigo-700 border border-indigo-200/75 hover:bg-indigo-100/80 hover:border-indigo-300/80 active:bg-indigo-200/60 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/25 dark:hover:bg-indigo-500/25",
  danger:
    "bg-rose-600 text-white border border-rose-600/90 hover:bg-rose-500 active:bg-rose-700 shadow-[0_1px_2px_rgba(225,29,72,0.25),inset_0_1px_0_rgba(255,255,255,0.16)] dark:bg-rose-500 dark:border-rose-400/40 dark:hover:bg-rose-400",
  dangerSoft:
    "bg-rose-50 text-rose-700 border border-rose-200/80 hover:bg-rose-100/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/25 dark:hover:bg-rose-500/25",
  ghost:
    "bg-transparent text-slate-600 border border-transparent hover:bg-slate-100/85 hover:text-slate-900 active:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100",
  link: "bg-transparent text-indigo-600 border-0 hover:text-indigo-500 p-0 h-auto shadow-none dark:text-indigo-400 dark:hover:text-indigo-300",
};

const sizeClasses: Record<ButtonSize, string> = {
  xs: "h-7 px-2.5 text-xs rounded-lg gap-1.5 [&_svg]:size-3.5",
  sm: "h-8 px-3 text-[13px] rounded-lg gap-1.5 [&_svg]:size-3.5",
  md: "h-9 px-3.5 text-sm rounded-xl gap-2 [&_svg]:size-4",
  lg: "h-10 px-4 text-sm rounded-xl gap-2 [&_svg]:size-4",
  icon: "size-9 p-0 rounded-xl justify-center [&_svg]:size-4",
  iconSm: "size-8 p-0 rounded-lg justify-center [&_svg]:size-4",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "secondary",
      size = "md",
      type = "button",
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex items-center justify-center font-medium whitespace-nowrap select-none cursor-pointer transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 focus-visible:ring-offset-1 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950",
        "disabled:opacity-45 disabled:pointer-events-none disabled:cursor-not-allowed",
        "[&_svg]:shrink-0",
        variantClasses[variant],
        variant !== "link" && sizeClasses[size],
        className,
      )}
      {...props}
    />
  ),
);
Button.displayName = "Button";
