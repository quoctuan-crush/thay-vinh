import { Trash2 } from "lucide-react";
import { edit, update } from "../../store/exam.store";
import { Button, Checkbox, cn } from "../../components/ui";
import { fields, monoKeys } from "./Editor.config";
import type { useEditor } from "./useEditor";

type Props = ReturnType<typeof useEditor>["editorTable"];
export function EditorTable({
  filtered,
  table,
  tab,
  start,
  index,
  health,
  toggle,
  replace,
  rows,
}: Props) {
  return (
    <>
      {" "}
      {filtered.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                <th className="w-11 px-3 py-2.5 text-center">#</th>
                {fields[tab].map(([key, label]) => (
                  <th
                    key={key}
                    className={cn(
                      "px-2.5 py-2.5 whitespace-nowrap",
                      (key === "requireLab" || key === "lab") && "text-center",
                    )}
                  >
                    {label}
                  </th>
                ))}
                <th className="w-11 px-2 py-2.5" aria-label="Thao tác" />
              </tr>
            </thead>
            <tbody
              ref={table}
              className="divide-y divide-slate-200/65 dark:divide-slate-800/75"
            >
              {filtered.slice(start, start + 50).map(({ row, i }) => {
                const active = index === i;
                const rowIssues = health.rowMap.get(`${tab}:${i}`);
                const rowHasError = rowIssues?.some(
                  (x) => x.severity === "error",
                );
                const rowHasWarn =
                  !rowHasError &&
                  rowIssues?.some((x) => x.severity === "warning");
                const rowTooltip = rowIssues?.map((x) => x.message).join(" • ");

                return (
                  <tr
                    key={i}
                    onFocus={() => update({ row: i })}
                    className={cn(
                      "transition-colors",
                      active
                        ? "bg-indigo-50/45 dark:bg-indigo-500/10"
                        : rowHasError
                          ? "bg-rose-50/25 hover:bg-rose-50/45 dark:bg-rose-500/5 dark:hover:bg-rose-500/10"
                          : "hover:bg-slate-50/70 dark:hover:bg-slate-800/35",
                    )}
                  >
                    <td className="px-2 py-1.5 text-center">
                      <button
                        type="button"
                        title={rowTooltip}
                        onClick={() => {
                          update({ row: i });
                          if (tab === "courses") toggle(true);
                        }}
                        className={cn(
                          "inline-grid size-7 place-items-center rounded-lg font-mono text-xs font-semibold tabular-nums cursor-pointer transition-colors",
                          active
                            ? "bg-indigo-600 text-white dark:bg-indigo-500"
                            : rowHasError
                              ? "bg-rose-100 text-rose-700 ring-1 ring-inset ring-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/40"
                              : rowHasWarn
                                ? "bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/40"
                                : "text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200",
                        )}
                      >
                        {i + 1}
                      </button>
                    </td>
                    {fields[tab].map(([key, label]) => {
                      const value = (row as Record<string, string | boolean>)[
                        key
                      ];
                      const aria = label + " dòng " + (i + 1);
                      const wide = key === "name" || key === "lecturer";
                      const shortNum =
                        key === "enrolled" ||
                        key === "durationMinutes" ||
                        key === "invigilators" ||
                        key === "maxRooms" ||
                        key === "capacity";
                      const cellIssue = health.cellMap.get(
                        `${tab}:${i}:${key}`,
                      );
                      const isCellErr = cellIssue?.severity === "error";
                      const isCellWarn = cellIssue?.severity === "warning";

                      return (
                        <td
                          key={key}
                          className={cn(
                            "px-1.5 py-1.5",
                            typeof value === "boolean" && "text-center",
                          )}
                        >
                          {typeof value === "boolean" ? (
                            <Checkbox
                              aria-label={aria}
                              title={cellIssue?.message}
                              checked={value}
                              onChange={(e) =>
                                replace(i, { [key]: e.target.checked })
                              }
                            />
                          ) : (
                            <input
                              aria-label={aria}
                              title={cellIssue?.message}
                              value={value}
                              onChange={(e) =>
                                replace(i, { [key]: e.target.value })
                              }
                              className={cn(
                                "h-8 w-full rounded-lg border px-2.5 text-[13.5px] text-slate-900 transition-colors",
                                "focus:bg-white focus:outline-none focus:ring-2 dark:text-slate-100 dark:focus:bg-slate-900",
                                isCellErr
                                  ? "border-rose-300/95 bg-rose-50/60 focus:border-rose-500 focus:ring-rose-500/25 dark:border-rose-500/50 dark:bg-rose-500/12 dark:focus:border-rose-400"
                                  : isCellWarn
                                    ? "border-amber-300/90 bg-amber-50/50 focus:border-amber-500 focus:ring-amber-500/25 dark:border-amber-500/45 dark:bg-amber-500/10"
                                    : "border-transparent bg-transparent hover:border-slate-200/90 hover:bg-white/80 focus:border-indigo-500 focus:ring-indigo-500/20 dark:hover:border-slate-700 dark:hover:bg-slate-900/70 dark:focus:border-indigo-400",
                                wide
                                  ? "min-w-[180px]"
                                  : shortNum
                                    ? "min-w-[78px]"
                                    : "min-w-[110px]",
                                monoKeys.has(key) &&
                                  "font-mono text-[12.5px] tabular-nums",
                              )}
                            />
                          )}
                        </td>
                      );
                    })}
                    <td className="px-2 py-1.5 text-center">
                      <Button
                        variant="ghost"
                        size="iconSm"
                        aria-label={"Xóa dòng " + (i + 1)}
                        className="text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                        onClick={() => {
                          edit({ [tab]: rows.filter((_, j) => j !== i) });
                          update({ row: Math.max(0, i - 1) });
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
