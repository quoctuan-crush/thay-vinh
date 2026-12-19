import { Clock3 } from "lucide-react";
import { dmy } from "../../utils/format";
import { Badge } from "../../components/ui";
import type { useResults } from "./useResults";

type Props = ReturnType<typeof useResults>["scheduleBoard"];
export function ScheduleBoard({ groupedByDate, dates, names }: Props) {
  return (
    <div className="space-y-5 p-5">
      {groupedByDate.map(([date, slotMap]) => (
        <div key={date} className="space-y-3">
          <div className="flex items-center gap-2.5">
            <Badge variant="indigo" className="px-3 py-1 text-xs">
              Ngày {dmy(date)}
            </Badge>
            <div className="h-px flex-1 bg-slate-200/80 dark:bg-slate-800" />
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {[...slotMap.entries()].map(([slotId, exams]) => {
              const slotInfo = dates.get(slotId);
              return (
                <div
                  key={slotId}
                  className="flex flex-col rounded-2xl border border-slate-200/85 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/50"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-slate-200/75 pb-2.5 dark:border-slate-800">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      <Clock3 className="size-3.5" />
                      {slotId} · {slotInfo?.time ?? ""}
                    </span>
                    <Badge variant="neutral">{exams.length} môn</Badge>
                  </div>

                  <div className="space-y-2.5">
                    {exams.map((e) => {
                      const c = names.get(e.courseId);
                      return (
                        <div
                          key={e.courseId}
                          className="rounded-xl border border-slate-200/85 bg-white p-3 shadow-2xs space-y-2 dark:border-slate-800 dark:bg-[#111726]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <b className="block text-sm font-semibold text-slate-900 dark:text-white">
                                {c?.name || e.courseId}
                              </b>
                              <small className="font-mono text-xs text-slate-500 dark:text-slate-400">
                                {e.courseId}
                                {c?.lecturer ? ` · ${c.lecturer}` : ""}
                              </small>
                            </div>
                            <Badge variant="neutral">{e.enrolled} SV</Badge>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {c?.requireLab && (
                              <Badge variant="sky">Phòng máy</Badge>
                            )}
                            {e.rooms.map((r) => (
                              <span
                                key={r.roomId}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200/85 bg-slate-50 px-2 py-0.5 font-mono text-[11.5px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              >
                                {r.roomId}
                                <small className="text-indigo-600 dark:text-indigo-300">
                                  {r.allocated}/{r.capacity}
                                </small>
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
