import { Sparkles, UploadCloud, Table2, Code2, X } from "lucide-react";
import { autoFixStagedFile, type FileSlotIndex } from "./diagnostics";
import {
  Badge,
  Button,
  CardContent,
  CardDescription,
  CardTitle,
  IconTile,
  Textarea,
  cn,
} from "../../components/ui";
import { slotNames } from "./ValidationPage.config";
import type { useValidation } from "./useValidation";

type Props = ReturnType<typeof useValidation>["fileIssues"];
export function FileIssues({
  setDragging,
  load,
  dragging,
  stagedCount,
  busy,
  uploads,
  fileReport,
  activeSlot,
  setSelectedSlot,
  activeUpload,
  setFileMode,
  fileMode,
  change,
  activeSummary,
  preview,
  lineIssueMap,
}: Props) {
  return (
    <CardContent
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        load(e.dataTransfer.files);
      }}
      className={cn(
        "space-y-5 pt-5 transition-colors",
        dragging && "bg-indigo-50/30 dark:bg-indigo-950/20",
      )}
    >
      {stagedCount === 0 ? (
        <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-300/90 bg-slate-50/60 px-6 py-12 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/25 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-indigo-400/60">
          <IconTile tone="indigo" size="lg">
            <UploadCloud />
          </IconTile>
          <div className="space-y-1">
            <CardTitle className="justify-center">
              Kéo thả hoặc chọn tệp CSV / DIMACS để kiểm tra thử
            </CardTitle>
            <CardDescription>
              Hệ thống sẽ phân tích cấu trúc bảng, đánh dấu các dòng/cột bị sai
              sót và cho phép sửa trực tiếp trước khi nạp vào kỳ thi.
            </CardDescription>
          </div>
          <span className="mt-1 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs">
            Chọn tệp để kiểm định
          </span>
          <input
            type="file"
            aria-label="Chọn tệp để kiểm định"
            accept=".csv,.col,.dim,.dimacs,.edge,.txt"
            multiple
            disabled={busy}
            className="sr-only"
            onChange={(e) => {
              load(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {uploads.map((u, idx) => {
                if (!u) return null;
                const s = idx as FileSlotIndex;
                const sum = fileReport?.summaries[s];
                const active = s === activeSlot;
                return (
                  <button
                    key={slotNames[s]}
                    type="button"
                    onClick={() => setSelectedSlot(s)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer",
                      active
                        ? "border-indigo-500 bg-indigo-50/80 text-indigo-700 shadow-2xs dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-200"
                        : "border-slate-200/85 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
                    )}
                  >
                    <span>{u.name}</span>
                    {sum && (
                      <Badge
                        variant={
                          sum.errorCount > 0
                            ? "rose"
                            : sum.warningCount > 0
                              ? "warning"
                              : "success"
                        }
                      >
                        {sum.errorCount > 0
                          ? `${sum.errorCount} lỗi`
                          : sum.warningCount > 0
                            ? `${sum.warningCount} lưu ý`
                            : "Hợp lệ"}
                      </Badge>
                    )}
                  </button>
                );
              })}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-400">
                <UploadCloud className="size-3.5" />
                Thêm tệp khác
                <input
                  type="file"
                  accept=".csv,.col,.dim,.dimacs,.edge,.txt"
                  multiple
                  disabled={busy}
                  className="sr-only"
                  onChange={(e) => {
                    load(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            {activeUpload && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/85 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setFileMode("preview")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer",
                      fileMode === "preview"
                        ? "bg-white text-indigo-700 shadow-2xs dark:bg-slate-800 dark:text-indigo-300"
                        : "text-slate-600 dark:text-slate-400",
                    )}
                  >
                    <Table2 className="size-3.5" />
                    Bảng xem trước
                  </button>
                  <button
                    type="button"
                    onClick={() => setFileMode("code")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer",
                      fileMode === "code"
                        ? "bg-white text-indigo-700 shadow-2xs dark:bg-slate-800 dark:text-indigo-300"
                        : "text-slate-600 dark:text-slate-400",
                    )}
                  >
                    <Code2 className="size-3.5" />
                    Mã nguồn đánh số dòng
                  </button>
                </div>

                <Button
                  size="xs"
                  variant="ghost"
                  aria-label={"Bỏ tệp " + activeUpload.name}
                  onClick={() => change(activeSlot)}
                >
                  <X />
                  Bỏ tệp
                </Button>
              </div>
            )}
          </div>

          {activeSummary && activeSummary.issues.length > 0 && (
            <div className="space-y-2 rounded-xl border border-rose-200/80 bg-rose-50/40 p-3.5 dark:border-rose-500/30 dark:bg-rose-950/20">
              <div className="flex items-center justify-between">
                <strong className="text-xs font-semibold text-rose-800 dark:text-rose-200">
                  Chi tiết sai sót trong tệp {activeUpload?.name} (
                  {activeSummary.issues.length})
                </strong>
                <Button
                  size="xs"
                  variant="soft"
                  onClick={() => {
                    if (!activeUpload) return;
                    const res = autoFixStagedFile(
                      activeSlot,
                      activeUpload.text,
                    );
                    change(activeSlot, res.text);
                  }}
                >
                  <Sparkles />
                  Sửa tự động tệp này
                </Button>
              </div>
              <div className="max-h-44 space-y-1.5 overflow-y-auto">
                {activeSummary.issues.map((iss, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/85 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#111726]"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={iss.severity === "error" ? "rose" : "warning"}
                      >
                        {iss.line ? `Dòng ${iss.line}` : "Tiêu đề"}
                      </Badge>
                      {iss.column && (
                        <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                          [{iss.column}]
                        </span>
                      )}
                      <span className="text-slate-700 dark:text-slate-200">
                        {iss.message}
                      </span>
                    </div>
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => setFileMode("code")}
                    >
                      Sửa mã
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeUpload && fileMode === "preview" && preview ? (
            <div className="overflow-x-auto rounded-xl border border-slate-200/85 dark:border-slate-800">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/95 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
                    <th className="w-14 px-3 py-2.5 text-center">Dòng</th>
                    {preview.headers.map((h, idx) => (
                      <th
                        key={`${h}-${idx}`}
                        className="px-3 py-2.5 font-mono whitespace-nowrap"
                      >
                        {h || `(Cột ${idx + 1})`}
                      </th>
                    ))}
                    <th className="px-3 py-2.5">Trạng thái dòng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/75">
                  {preview.rows.map((r) => {
                    const rowIssues = lineIssueMap.get(r.line) ?? [];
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
                            ? "bg-rose-50/55 dark:bg-rose-500/10"
                            : hasWarn
                              ? "bg-amber-50/50 dark:bg-amber-500/10"
                              : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40",
                        )}
                      >
                        <td className="px-3 py-2 text-center font-mono font-semibold tabular-nums text-slate-400">
                          {r.line}
                        </td>
                        {preview.headers.map((_, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-3 py-2 font-mono text-slate-800 dark:text-slate-200"
                          >
                            {r.cells[cIdx] ?? (
                              <span className="text-rose-500 italic">
                                (thiếu cột)
                              </span>
                            )}
                          </td>
                        ))}
                        <td className="px-3 py-2">
                          {rowIssues.length > 0 ? (
                            <span
                              className={cn(
                                "font-medium",
                                hasErr
                                  ? "text-rose-600 dark:text-rose-300"
                                  : "text-amber-700 dark:text-amber-300",
                              )}
                            >
                              {rowIssues.map((i) => i.message).join(" · ")}
                            </span>
                          ) : (
                            <Badge variant="success">Hợp lệ</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {preview.totalRows > preview.rows.length && (
                <div className="border-t border-slate-200/80 bg-slate-50/70 px-4 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/50">
                  Đang hiển thị {preview.rows.length}/{preview.totalRows} dòng
                  đầu tiên. Toàn bộ {preview.totalRows} dòng đều đã được quét
                  lỗi.
                </div>
              )}
            </div>
          ) : activeUpload ? (
            <div className="grid grid-cols-[48px_1fr] overflow-hidden rounded-xl border border-slate-200/85 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/70">
              <div
                aria-hidden="true"
                className="select-none border-r border-slate-200/80 py-2.5 text-right font-mono text-xs leading-5 text-slate-400 dark:border-slate-800"
              >
                {activeUpload.text.split("\n").map((_, idx) => {
                  const ln = idx + 1;
                  const hasIssue = lineIssueMap.has(ln);
                  return (
                    <div
                      key={ln}
                      className={cn(
                        "px-2",
                        hasIssue &&
                          "bg-rose-100 font-bold text-rose-700 dark:bg-rose-500/25 dark:text-rose-300",
                      )}
                    >
                      {ln}
                    </div>
                  );
                })}
              </div>
              <Textarea
                aria-label="Mã nguồn tệp kiểm định"
                rows={Math.min(
                  18,
                  Math.max(8, activeUpload.text.split("\n").length + 1),
                )}
                spellCheck={false}
                value={activeUpload.text}
                disabled={busy}
                onChange={(e) => change(activeSlot, e.target.value)}
                className="rounded-none border-0 bg-transparent font-mono text-xs leading-5 shadow-none focus:ring-0"
              />
            </div>
          ) : null}
        </>
      )}
    </CardContent>
  );
}
