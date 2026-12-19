import { ArrowRight, X, ShieldCheck, LocateFixed } from "lucide-react";
import { labels } from "../../app/navigation";
import { navigate } from "../../app/navigate";
import { Badge, Button, cn } from "../../components/ui";
import type { useEditor } from "./useEditor";

type Props = ReturnType<typeof useEditor>["editorIssues"];
export function EditorIssues({
  auditOpen,
  health,
  setAuditScope,
  auditScope,
  tab,
  setAuditOpen,
  auditIssues,
  focusIssue,
}: Props) {
  return (
    <>
      {" "}
      {auditOpen && (
        <section
          aria-label="Bảng kiểm tra sai sót dữ liệu"
          className="border-b border-slate-200/80 bg-slate-50/75 px-5 py-4 space-y-3.5 dark:border-slate-800 dark:bg-slate-900/55"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <strong className="text-sm font-semibold text-slate-900 dark:text-white">
                Trung tâm kiểm định chéo 3 bảng
              </strong>
              <Badge variant="indigo">
                {health.stats.conflictEdges} cạnh xung đột
              </Badge>
              <Badge variant="sky">
                Tối đa {health.stats.maxSlotSeats} ghế / ca
              </Badge>
              {health.stats.labCourses > 0 && (
                <Badge variant={health.stats.labRooms > 0 ? "success" : "rose"}>
                  {health.stats.labCourses} môn phòng máy ·{" "}
                  {health.stats.labRooms} phòng máy
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/85 bg-white p-0.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setAuditScope("all")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer",
                    auditScope === "all"
                      ? "bg-indigo-600 text-white dark:bg-indigo-500"
                      : "text-slate-600 dark:text-slate-400",
                  )}
                >
                  cả 3 bảng ({health.issues.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAuditScope("tab")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer",
                    auditScope === "tab"
                      ? "bg-indigo-600 text-white dark:bg-indigo-500"
                      : "text-slate-600 dark:text-slate-400",
                  )}
                >
                  {labels[tab]} (
                  {health.byView[tab].errors + health.byView[tab].warnings})
                </button>
              </div>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => navigate("audit")}
              >
                Mở trạm kiểm tra đầy đủ
                <ArrowRight />
              </Button>
              <Button
                variant="ghost"
                size="iconSm"
                aria-label="Đóng rà soát"
                onClick={() => setAuditOpen(false)}
              >
                <X />
              </Button>
            </div>
          </div>

          {auditIssues.length === 0 ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
              <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              Không phát hiện lỗi hay cảnh báo nào. Dữ liệu đã sẵn sàng để
              chuyển sang bước xếp lịch.
            </div>
          ) : (
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {auditIssues.map((iss) => (
                <div
                  key={iss.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/85 bg-white px-3.5 py-2.5 text-xs shadow-2xs dark:border-slate-800 dark:bg-[#111726]"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={iss.severity === "error" ? "rose" : "warning"}
                      >
                        {iss.severity === "error" ? "Lỗi chặn" : "Lưu ý"}
                      </Badge>
                      <Badge variant="neutral">{labels[iss.view]}</Badge>
                      <strong className="font-semibold text-slate-900 dark:text-slate-100">
                        {iss.title}
                      </strong>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {iss.message}
                    </p>
                  </div>
                  <Button
                    size="xs"
                    variant={
                      iss.severity === "error" ? "dangerSoft" : "secondary"
                    }
                    onClick={() => focusIssue(iss)}
                  >
                    <LocateFixed />
                    {iss.row !== undefined
                      ? `Đến dòng ${iss.row + 1}`
                      : `Mở ${labels[iss.view]}`}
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
