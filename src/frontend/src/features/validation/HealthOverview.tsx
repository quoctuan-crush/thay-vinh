import {
  ShieldAlert,
  TriangleAlert,
  Sparkles,
  Download,
  ArrowRight,
  Check,
} from "lucide-react";
import { review } from "../../app/navigate";
import { Badge, Button, Card, IconTile, cn } from "../../components/ui";
import type { useValidation } from "./useValidation";

type Props = ReturnType<typeof useValidation>["healthOverview"];
export function HealthOverview({
  totalErrors,
  readinessScore,
  totalWarnings,
  busy,
  handleAutoFixAll,
  handleExportReport,
  stagedCount,
  fileReport,
  apply,
  draftHealth,
  pillars,
}: Props) {
  return (
    <>
      {" "}
      <Card className="relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -top-20 -right-20 size-64 rounded-full bg-indigo-500/8 blur-3xl dark:bg-indigo-500/15" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "grid size-14 shrink-0 place-items-center rounded-2xl font-mono text-base font-bold tabular-nums ring-1 ring-inset",
                totalErrors === 0
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30"
                  : "bg-rose-50 text-rose-700 ring-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30",
              )}
            >
              {readinessScore}%
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold tracking-[-0.02em] text-slate-900 dark:text-white">
                  {totalErrors === 0
                    ? "Dữ liệu đạt chuẩn · Sẵn sàng xếp lịch tự động"
                    : `Phát hiện ${totalErrors} sai sót dữ liệu cần xử lý`}
                </h2>
                <Badge
                  variant={
                    totalErrors > 0
                      ? "rose"
                      : totalWarnings > 0
                        ? "warning"
                        : "success"
                  }
                >
                  {totalErrors > 0
                    ? `${totalErrors} lỗi chặn`
                    : totalWarnings > 0
                      ? `${totalWarnings} lưu ý`
                      : "0 lỗi"}
                </Badge>
              </div>
              <p className="max-w-2xl text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                Trạm kiểm định tự động đối chiếu cú pháp tệp CSV/DIMACS, sự
                thống nhất mã ca – mã môn, định mức giám thị, sức chứa phòng máy
                và các nhóm môn xung đột trước khi gọi bộ giải xếp lịch.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="soft"
              size="sm"
              disabled={busy}
              onClick={handleAutoFixAll}
              title="Chuẩn hóa ngày dd/mm/yyyy, giờ HH:MM, dấu |, cắt khoảng trắng thừa và đồng bộ sĩ số theo mã sinh viên"
            >
              <Sparkles />
              Sửa nhanh định dạng
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={handleExportReport}
            >
              <Download />
              Xuất biên bản (.csv)
            </Button>
            {stagedCount > 0 && (fileReport?.errorCount ?? 0) === 0 ? (
              <Button
                variant="primary"
                size="sm"
                disabled={busy}
                onClick={apply}
              >
                Nhập {stagedCount} tệp vào bảng
                <ArrowRight />
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                disabled={busy || draftHealth.errorCount > 0}
                onClick={review}
              >
                Tiếp tục xếp lịch
                <ArrowRight />
              </Button>
            )}
          </div>
        </div>
      </Card>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {pillars.map(({ title, Icon, ok, warn, stat, desc, action }) => (
          <button
            key={title}
            type="button"
            onClick={action}
            className={cn(
              "group flex flex-col justify-between gap-3 rounded-2xl border bg-white p-4 text-left shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md cursor-pointer dark:bg-[#111726]",
              !ok
                ? "border-rose-200/95 hover:border-rose-300 dark:border-rose-500/35"
                : warn
                  ? "border-amber-200/95 hover:border-amber-300 dark:border-amber-500/35"
                  : "border-slate-200/85 hover:border-indigo-300 dark:border-slate-800/85 dark:hover:border-indigo-500/45",
            )}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <IconTile
                  size="sm"
                  tone={!ok ? "rose" : warn ? "amber" : "emerald"}
                >
                  <Icon />
                </IconTile>
                <strong className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {title}
                </strong>
              </div>
              {!ok ? (
                <ShieldAlert className="size-4 shrink-0 text-rose-500" />
              ) : warn ? (
                <TriangleAlert className="size-4 shrink-0 text-amber-500" />
              ) : (
                <Check className="size-4 shrink-0 text-emerald-500" />
              )}
            </div>
            <div className="space-y-1">
              <span
                className={cn(
                  "block font-mono text-xs font-semibold tabular-nums",
                  !ok
                    ? "text-rose-600 dark:text-rose-400"
                    : warn
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-emerald-700 dark:text-emerald-300",
                )}
              >
                {stat}
              </span>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {desc}
              </p>
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
