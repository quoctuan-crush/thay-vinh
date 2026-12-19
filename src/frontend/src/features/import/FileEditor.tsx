import { FileCode2, Sparkles, Table2, Code2 } from "lucide-react";
import { type FileSlotIndex } from "../validation/diagnostics";
import { Badge, Button, InsetPanel, Textarea, cn } from "../../components/ui";
import type { useFileReview } from "./useFileReview";

type Props = ReturnType<typeof useFileReview>["fileEditor"];
export function FileEditor({
  currentFile,
  currentSummary,
  activeLine,
  editorMode,
  setEditorMode,
  busy,
  smartFixFile,
  fix,
  setFix,
  setActiveLine,
  jumpToIssue,
  currentPreview,
  currentLineIssues,
  editorRef,
  change,
}: Props) {
  return (
    <>
      {" "}
      {currentFile && (
        <InsetPanel className="space-y-3 border-indigo-200/80 dark:border-indigo-500/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <FileCode2 className="size-4 text-indigo-500" />
                Kiểm tra & sửa ·{" "}
                <span className="font-mono text-xs text-indigo-600 dark:text-indigo-300">
                  {currentFile.name}
                </span>
              </h3>
              {currentSummary && (
                <Badge
                  variant={
                    currentSummary.errorCount > 0
                      ? "rose"
                      : currentSummary.warningCount > 0
                        ? "warning"
                        : "success"
                  }
                >
                  {currentSummary.errorCount > 0
                    ? `${currentSummary.errorCount} lỗi trong tệp`
                    : currentSummary.warningCount > 0
                      ? `${currentSummary.warningCount} lưu ý`
                      : "Đã hợp lệ"}
                </Badge>
              )}
              {activeLine && editorMode === "code" && (
                <Badge variant="indigo">Đang trỏ dòng {activeLine}</Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/85 bg-white p-0.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setEditorMode("preview")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium cursor-pointer",
                    editorMode === "preview"
                      ? "bg-indigo-600 text-white dark:bg-indigo-500"
                      : "text-slate-600 dark:text-slate-400",
                  )}
                >
                  <Table2 className="size-3.5" />
                  Bảng xem trước
                </button>
                <button
                  type="button"
                  onClick={() => setEditorMode("code")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium cursor-pointer",
                    editorMode === "code"
                      ? "bg-indigo-600 text-white dark:bg-indigo-500"
                      : "text-slate-600 dark:text-slate-400",
                  )}
                >
                  <Code2 className="size-3.5" />
                  Mã nguồn
                </button>
              </div>

              <Button
                size="xs"
                variant="soft"
                disabled={busy}
                onClick={() => smartFixFile(fix)}
                title="Tự động chuẩn hóa ngày dd/mm/yyyy, giờ HH:MM, phòng máy 0/1, dấu phân cách | và cạnh trùng"
              >
                <Sparkles />
                Sửa nhanh định dạng
              </Button>
              <Button
                size="xs"
                variant="secondary"
                onClick={() => {
                  setFix(-1);
                  setActiveLine(null);
                }}
              >
                Đóng trình sửa
              </Button>
            </div>
          </div>

          {currentSummary && currentSummary.issues.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Nhảy nhanh tới lỗi:
              </span>
              {currentSummary.issues.slice(0, 10).map((iss, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    jumpToIssue(fix as FileSlotIndex, iss.line ?? 1, "code")
                  }
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[11px] font-semibold transition-colors cursor-pointer",
                    iss.severity === "error"
                      ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                      : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
                  )}
                >
                  Dòng {iss.line ?? 1}
                  {iss.column ? ` · ${iss.column}` : ""}
                </button>
              ))}
            </div>
          )}

          {editorMode === "preview" && currentPreview ? (
            <div className="max-h-80 overflow-auto rounded-xl border border-slate-200/85 bg-white dark:border-slate-800 dark:bg-[#111726]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-slate-50/95 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-900/95 dark:text-slate-400">
                  <tr className="border-b border-slate-200/80 dark:border-slate-800">
                    <th className="w-12 px-2.5 py-2 text-center">Dòng</th>
                    {currentPreview.headers.map((h, idx) => (
                      <th
                        key={`${h}-${idx}`}
                        className="px-2.5 py-2 font-mono whitespace-nowrap"
                      >
                        {h || `Cột ${idx + 1}`}
                      </th>
                    ))}
                    <th className="px-2.5 py-2">Kiểm định</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/75">
                  {currentPreview.rows.map((r) => {
                    const rowIssues = currentLineIssues.get(r.line) ?? [];
                    const hasErr = rowIssues.some(
                      (i) => i.severity === "error",
                    );
                    const hasWarn =
                      !hasErr &&
                      rowIssues.some((i) => i.severity === "warning");
                    return (
                      <tr
                        key={r.line}
                        className={cn(
                          hasErr
                            ? "bg-rose-50/60 dark:bg-rose-500/12"
                            : hasWarn
                              ? "bg-amber-50/55 dark:bg-amber-500/10"
                              : "hover:bg-slate-50/75 dark:hover:bg-slate-800/40",
                        )}
                      >
                        <td className="px-2.5 py-2 text-center font-mono font-semibold tabular-nums text-slate-400">
                          {r.line}
                        </td>
                        {currentPreview.headers.map((_, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-2.5 py-2 font-mono text-slate-800 dark:text-slate-200"
                          >
                            {r.cells[cIdx] ?? (
                              <span className="text-rose-500 italic">
                                (thiếu)
                              </span>
                            )}
                          </td>
                        ))}
                        <td className="px-2.5 py-2">
                          {rowIssues.length > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                jumpToIssue(
                                  fix as FileSlotIndex,
                                  r.line,
                                  "code",
                                )
                              }
                              className={cn(
                                "text-left font-medium underline-offset-2 hover:underline cursor-pointer",
                                hasErr
                                  ? "text-rose-600 dark:text-rose-300"
                                  : "text-amber-700 dark:text-amber-300",
                              )}
                            >
                              {rowIssues.map((i) => i.message).join(" · ")}
                            </button>
                          ) : (
                            <Badge variant="success">Đạt</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-[44px_1fr] overflow-hidden rounded-xl border border-slate-200/85 bg-white dark:border-slate-800 dark:bg-slate-900/90">
              <div
                aria-hidden="true"
                className="select-none border-r border-slate-200/80 bg-slate-50/90 py-2.5 text-right font-mono text-xs leading-5 text-slate-400 dark:border-slate-800 dark:bg-slate-950/50"
              >
                {currentFile.text.split("\n").map((_, idx) => {
                  const ln = idx + 1;
                  const hasIss = currentLineIssues.has(ln);
                  return (
                    <div
                      key={ln}
                      className={cn(
                        "px-2",
                        hasIss &&
                          "bg-rose-100 font-bold text-rose-700 dark:bg-rose-500/25 dark:text-rose-300",
                      )}
                    >
                      {ln}
                    </div>
                  );
                })}
              </div>
              <Textarea
                ref={editorRef}
                aria-label="Nội dung tệp"
                rows={Math.min(
                  15,
                  Math.max(8, currentFile.text.split("\n").length + 1),
                )}
                value={currentFile.text}
                disabled={busy}
                spellCheck={false}
                className="rounded-none border-0 bg-transparent font-mono text-xs leading-5 shadow-none focus:ring-0"
                onChange={(e) => change(fix, e.target.value)}
              />
            </div>
          )}
        </InsetPanel>
      )}
    </>
  );
}
