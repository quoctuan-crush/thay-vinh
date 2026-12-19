import {
  Plus,
  CalendarDays,
  Users,
  ShieldCheck,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { labels, editors } from "../../app/navigation";
import { navigate } from "../../app/navigate";
import { Button, cn } from "../../components/ui";
import type { useEditor } from "./useEditor";

type Props = ReturnType<typeof useEditor>["editorToolbar"];
export function EditorToolbar({
  tab,
  health,
  draft,
  auditOpen,
  setAuditOpen,
  tools,
  busy,
  rows,
  toggle,
  add,
}: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
      <div
        aria-label="Các bảng dữ liệu"
        className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/85 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900/85"
      >
        {editors.map((key) => {
          const active = tab === key;
          const counts = health.byView[key];
          const hasRowData = draft[key].length > 0;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => navigate(key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium tabular-nums transition-all cursor-pointer",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40",
                active
                  ? "bg-white text-indigo-700 shadow-2xs ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-indigo-300 dark:ring-slate-700"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100",
              )}
            >
              <span>
                {labels[key]} · {draft[key].length}
              </span>
              {hasRowData && counts.errors > 0 && (
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-rose-500"
                />
              )}
              {hasRowData && counts.errors === 0 && counts.warnings > 0 && (
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-amber-500"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={
            health.errorCount > 0 && draft.courses.length > 0
              ? "dangerSoft"
              : "secondary"
          }
          aria-expanded={auditOpen}
          onClick={() => setAuditOpen(!auditOpen)}
        >
          {health.errorCount > 0 ? (
            <ShieldAlert className="text-rose-600 dark:text-rose-400" />
          ) : health.warningCount > 0 ? (
            <TriangleAlert className="text-amber-600 dark:text-amber-400" />
          ) : (
            <ShieldCheck className="text-emerald-600 dark:text-emerald-400" />
          )}
          <span>
            {health.errorCount > 0
              ? `Rà soát · ${health.errorCount} lỗi`
              : health.warningCount > 0
                ? `Rà soát · ${health.warningCount} lưu ý`
                : "Dữ liệu hợp lệ"}
          </span>
        </Button>

        {tab === "courses" && (
          <Button
            id="roster"
            variant="secondary"
            size="sm"
            aria-expanded={tools}
            disabled={busy || !rows.length}
            onClick={() => toggle(!tools)}
          >
            <Users />
            Sinh viên · F4
          </Button>
        )}
        {tab === "slots" && (
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            aria-expanded={tools}
            onClick={() => toggle(!tools)}
          >
            <CalendarDays />
            Tạo nhiều ca
          </Button>
        )}
        <Button
          variant="soft"
          size="sm"
          id="btn-add-row"
          onClick={add}
          disabled={busy}
        >
          <Plus />
          Thêm dòng
        </Button>
      </div>
    </div>
  );
}
