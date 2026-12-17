import { useEffect, useRef, type ReactNode } from "react";
import { CircleAlert, X } from "lucide-react";
import { Button } from "./button";
import { cn } from "./cn";

export function ModalDialog({
  title,
  close,
  children,
  className,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute("open", "");
    return () => dialog.close?.();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className={cn(
        "m-auto w-[min(520px,calc(100vw-24px))] max-h-[min(86dvh,720px)] overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-0 text-slate-900",
        "shadow-[0_24px_64px_-12px_rgba(15,23,42,0.28),0_0_0_1px_rgba(15,23,42,0.04)]",
        "backdrop:bg-slate-950/45 backdrop:backdrop-blur-[2px]",
        "dark:border-slate-800 dark:bg-[#111726] dark:text-slate-100 dark:shadow-[0_24px_70px_-12px_rgba(0,0,0,0.75)] dark:backdrop:bg-black/65",
        className,
      )}
    >
      <div className="flex max-h-[min(86dvh,720px)] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-slate-800/85">
          <h2
            id="dialog-title"
            className="text-base font-semibold tracking-[-0.015em] text-slate-900 dark:text-slate-100"
          >
            {title}
          </h2>
          <Button
            variant="ghost"
            size="iconSm"
            aria-label="Đóng"
            onClick={close}
          >
            <X />
          </Button>
        </div>
        <div className="overflow-y-auto px-5 py-4 space-y-4 text-sm text-slate-600 dark:text-slate-300">
          {children}
        </div>
      </div>
    </dialog>
  );
}

export function AlertBanner({
  variant = "error",
  children,
  onDismiss,
  action,
}: {
  variant?: "error" | "warning";
  children: ReactNode;
  onDismiss?: () => void;
  action?: ReactNode;
}) {
  const isError = variant === "error";
  return (
    <div
      role={isError ? "alert" : undefined}
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xs",
        isError
          ? "border-rose-200/90 bg-rose-50/90 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
          : "border-amber-200/90 bg-amber-50/90 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200",
      )}
    >
      <CircleAlert
        className={cn(
          "size-4.5 shrink-0",
          isError
            ? "text-rose-600 dark:text-rose-400"
            : "text-amber-600 dark:text-amber-400",
        )}
      />
      <span className="flex-1 min-w-[200px] font-medium">{children}</span>
      {action}
      {onDismiss && (
        <Button
          variant="ghost"
          size="iconSm"
          aria-label="Đóng thông báo"
          onClick={onDismiss}
          className={
            isError
              ? "text-rose-700 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-500/20"
              : "text-amber-700 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-500/20"
          }
        >
          <X />
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200/90 bg-slate-50/50 px-6 py-10 text-center dark:border-slate-800 dark:bg-slate-900/30",
        className,
      )}
    >
      {icon}
      <strong className="text-sm font-semibold text-slate-800 dark:text-slate-100">
        {title}
      </strong>
      {description && (
        <span className="max-w-sm text-[13px] text-slate-500 dark:text-slate-400">
          {description}
        </span>
      )}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
