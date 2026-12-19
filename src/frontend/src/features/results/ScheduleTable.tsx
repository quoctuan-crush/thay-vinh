import { dmy } from "../../utils/format";
import { Badge, cn } from "../../components/ui";
import type { useResults } from "./useResults";

type Props = ReturnType<typeof useResults>["scheduleTable"];
export function ScheduleTable({ rows, names, dates }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
            {[
              "Ngày và ca thi",
              "Môn thi",
              "Phòng thi · đã xếp / sức chứa",
              "Sĩ số",
              "Giảng viên",
              "Thời lượng",
            ].map((x) => (
              <th key={x} className="px-4 py-3 whitespace-nowrap">
                {x}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((e, i) => {
            const c = names.get(e.courseId);
            const sameSlot = rows[i - 1]?.slotId === e.slotId;
            return (
              <tr
                key={e.courseId}
                className={cn(
                  "transition-colors hover:bg-slate-50/75 dark:hover:bg-slate-800/40",
                  !sameSlot &&
                    i > 0 &&
                    "border-t border-slate-200/85 dark:border-slate-800",
                  sameSlot &&
                    "border-t border-dashed border-slate-200/55 dark:border-slate-800/55",
                )}
              >
                <td className="px-4 py-3 align-top whitespace-nowrap">
                  {!sameSlot && (
                    <div className="space-y-0.5">
                      <b className="block text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                        {dmy(e.date)}
                      </b>
                      <small className="inline-flex items-center gap-1.5 font-mono text-xs text-indigo-600 dark:text-indigo-400">
                        {[dates.get(e.slotId)?.time, e.slotId]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 align-top">
                  <b className="block font-semibold text-slate-900 dark:text-slate-100">
                    {c?.name || e.courseId}
                  </b>
                  <small className="mt-0.5 inline-flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{e.courseId}</span>
                    {c?.requireLab && <Badge variant="sky">Phòng máy</Badge>}
                  </small>
                </td>
                <td data-label="Phòng thi" className="px-4 py-3 align-top">
                  <div className="flex flex-wrap gap-1.5">
                    {e.rooms.map((r) => {
                      const ratio =
                        r.capacity > 0
                          ? Math.min(
                              100,
                              Math.round((r.allocated / r.capacity) * 100),
                            )
                          : 0;
                      return (
                        <span
                          key={r.roomId}
                          className="inline-flex flex-col gap-1 rounded-lg border border-slate-200/90 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700/85 dark:bg-slate-800/85 dark:text-slate-200"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <span className="font-mono">{r.roomId}</span>
                            <small className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                              {r.allocated}/{r.capacity}
                            </small>
                          </span>
                          <span className="h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                            <span
                              className="block h-full rounded-full bg-indigo-500 dark:bg-indigo-400"
                              style={{ width: `${ratio}%` }}
                            />
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </td>
                <td
                  data-label="Sĩ số"
                  className="px-4 py-3 align-top font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300"
                >
                  {e.enrolled}
                </td>
                <td
                  data-label="Giảng viên"
                  className="px-4 py-3 align-top text-slate-600 dark:text-slate-300"
                >
                  {c?.lecturer || "—"}
                </td>
                <td className="px-4 py-3 align-top whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-400">
                  {c?.durationMinutes ? c.durationMinutes + " phút" : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
