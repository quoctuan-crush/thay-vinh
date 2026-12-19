import { useMemo, useState } from "react";
import type { Batch, Exam, Run } from "../../../../shared/contracts";
import { plain } from "../../utils/format";
import { valid } from "../../store/exam.store";
import { Select } from "../../components/ui";
import { computeSlotMetrics } from "./charts/SlotLoadChart";

export function useResults({ batch, run }: { batch: Batch; run: Run }) {
  const [filter, set] = useState({
    query: "",
    slotId: "",
    courseId: "",
    roomId: "",
  });
  const [mode, setMode] = useState<"table" | "board">("table");
  const [showCharts, setShowCharts] = useState(true);

  const { courses, slots, rooms } = batch.catalog;
  const names = useMemo(
    () => new Map(courses.map((c) => [c.courseId, c])),
    [courses],
  );
  const dates = useMemo(
    () => new Map(slots.map((s) => [s.slotId, s])),
    [slots],
  );
  const runs = batch.runs.filter(valid);
  const schedule = useMemo(() => run.schedule ?? [], [run.schedule]);
  const slotMetrics = useMemo(
    () => computeSlotMetrics(batch.catalog, schedule),
    [batch.catalog, schedule],
  );
  const search = plain(filter.query).trim();

  const rows = schedule
    .filter((e) => {
      const c = names.get(e.courseId);
      return (
        (!filter.slotId || filter.slotId === e.slotId) &&
        (!filter.courseId || filter.courseId === e.courseId) &&
        (!filter.roomId || e.rooms.some((r) => r.roomId === filter.roomId)) &&
        plain(
          [
            e.courseId,
            c?.name,
            c?.lecturer,
            e.slotId,
            ...e.rooms.map((r) => r.roomId),
          ].join(" "),
        ).includes(search)
      );
    })
    .sort(
      (a, b) =>
        (a.date + dates.get(a.slotId)?.time).localeCompare(
          b.date + dates.get(b.slotId)?.time,
        ) || a.courseId.localeCompare(b.courseId),
    );

  const groupedByDate = useMemo(() => {
    const map = new Map<string, Map<string, Exam[]>>();
    for (const exam of rows) {
      const bySlot = map.get(exam.date) ?? new Map<string, Exam[]>();
      const list = bySlot.get(exam.slotId) ?? [];
      list.push(exam);
      bySlot.set(exam.slotId, list);
      map.set(exam.date, bySlot);
    }
    return [...map.entries()];
  }, [rows]);

  const options = (
    key: "slotId" | "courseId" | "roomId",
    label: string,
    values: string[],
  ) => (
    <Select
      aria-label={label}
      value={filter[key]}
      className="w-auto min-w-[138px]"
      onChange={(e) => set({ ...filter, [key]: e.target.value })}
    >
      <option value="">
        Tất cả {label} ({values.length})
      </option>
      {values.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </Select>
  );

  const places = rows.flatMap((e) => e.rooms);
  const rlImproved = run.optimization === "RL_APPLIED";

  return {
    showCharts,
    slotMetrics,
    filter,
    set,
    batch,
    schedule,
    run,
    rlImproved,
    setShowCharts,
    mode,
    setMode,
    runs,
    options,
    slots,
    courses,
    rooms,
    rows,
    places,
    scheduleBoard: { groupedByDate, dates, names },
    scheduleTable: { rows, names, dates },
  };
}
