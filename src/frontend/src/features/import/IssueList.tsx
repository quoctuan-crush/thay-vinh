import { ShieldCheck, ShieldAlert, TriangleAlert, Wrench } from "lucide-react";
import { type FileIssue } from "../validation/diagnostics";
import { Badge, Button, IconTile, cn } from "../../components/ui";
import { names } from "./ImportPage.config";
import type { useFileReview } from "./useFileReview";

type Props = ReturnType<typeof useFileReview>["issueList"];
export function IssueList({
  hasFiles,
  report,
  setFilter,
  filter,
  visibleIssues,
  jumpToIssue,
}: Props) {
  return (
    <>
      {" "}
      {hasFiles && (
        <section
          aria-label="Kết quả kiểm tra sai sót tệp"
          className={cn(
            "rounded-2xl border p-4 transition-colors",
            report.errorCount > 0
              ? "border-rose-200/90 bg-rose-50/40 dark:border-rose-500/30 dark:bg-rose-950/20"
              : report.warningCount > 0
                ? "border-amber-200/90 bg-amber-50/40 dark:border-amber-500/30 dark:bg-amber-950/20"
                : "border-emerald-200/90 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-950/20",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <IconTile
                size="sm"
                tone={
                  report.errorCount > 0
                    ? "rose"
                    : report.warningCount > 0
                      ? "amber"
                      : "emerald"
                }
              >
                {report.errorCount > 0 ? (
                  <ShieldAlert />
                ) : report.warningCount > 0 ? (
                  <TriangleAlert />
                ) : (
                  <ShieldCheck />
                )}
              </IconTile>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {report.errorCount > 0
                    ? `Phát hiện ${report.errorCount} sai sót dữ liệu cần khắc phục trước khi nhập`
                    : report.warningCount > 0
                      ? `Tệp hợp lệ cú pháp · Có ${report.warningCount} lưu ý đối chiếu`
                      : "Kiểm định tệp hoàn tất · Không phát hiện sai sót"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {report.errorCount === 0 && report.warningCount === 0
                    ? "Tiêu đề cột, định dạng mã, ngày giờ và tham chiếu chéo giữa các tệp đều khớp."
                    : "Bấm vào từng mục lỗi bên dưới để mở ngay dòng cần sửa hoặc dùng nút Sửa nhanh định dạng."}
                </p>
              </div>
            </div>

            {report.issues.length > 0 && (
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/85 bg-white/90 p-1 text-xs dark:border-slate-800 dark:bg-slate-900/90">
                {(
                  [
                    ["all", `Tất cả (${report.issues.length})`],
                    ["error", `Lỗi (${report.errorCount})`],
                    ["warning", `Lưu ý (${report.warningCount})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer",
                      filter === key
                        ? "bg-indigo-600 text-white dark:bg-indigo-500"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {visibleIssues.length > 0 && (
            <div className="mt-3.5 max-h-64 space-y-2 overflow-y-auto pr-1">
              {visibleIssues.map((issue: FileIssue, idx: number) => (
                <div
                  key={`${issue.slot}-${issue.line ?? 0}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/85 bg-white/95 px-3.5 py-2.5 text-xs shadow-2xs dark:border-slate-800 dark:bg-[#111726]/95"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={
                          issue.severity === "error" ? "rose" : "warning"
                        }
                      >
                        {issue.severity === "error" ? "Lỗi" : "Lưu ý"}
                      </Badge>
                      <Badge variant="neutral">{names[issue.slot]}</Badge>
                      {issue.line !== undefined && (
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          Dòng {issue.line}
                        </span>
                      )}
                      {issue.column && (
                        <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                          Cột {issue.column}
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] font-medium text-slate-800 dark:text-slate-200">
                      {issue.message}
                    </p>
                    {issue.hint && (
                      <p className="font-mono text-[11.5px] text-indigo-600 dark:text-indigo-400">
                        {issue.hint}
                      </p>
                    )}
                  </div>

                  <Button
                    size="xs"
                    variant={
                      issue.severity === "error" ? "dangerSoft" : "secondary"
                    }
                    onClick={() => jumpToIssue(issue.slot, issue.line, "code")}
                  >
                    <Wrench />
                    {issue.line ? `Sửa dòng ${issue.line}` : "Mở trình sửa"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}
