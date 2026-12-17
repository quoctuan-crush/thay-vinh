import { useMemo, useState } from "react";
import {
  ChartNoAxesColumn,
  Check,
  ArrowLeft,
  CalendarCheck,
  FilterX,
  Sparkles,
  Table2,
  LayoutGrid,
  Clock3,
  PieChart,
} from "lucide-react";
import type { Batch, Exam, Run } from "../../../shared/contracts";
import { dmy, plain } from "../entities/format";
import { update, valid, go } from "../entities/store";
import {
  Badge,
  BenchmarkComparisonCharts,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  RoomAndPenaltyVisual,
  SearchInput,
  Select,
  SlotLoadChart,
  cn,
  computeSlotMetrics,
} from "../components/ui";

export function Results({ batch, run }: { batch: Batch; run: Run }) {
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

  return (
    <div className="space-y-5">
      {showCharts && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Card className="p-5 xl:col-span-6">
            <SlotLoadChart
              metrics={slotMetrics}
              selectedSlotId={filter.slotId}
              onSelectSlot={(slotId) => set({ ...filter, slotId })}
            />
          </Card>
          <Card className="p-5 xl:col-span-6">
            <RoomAndPenaltyVisual
              catalog={batch.catalog}
              schedule={schedule}
              run={run}
              weights={batch.config.weights}
              selectedRoomId={filter.roomId}
              onSelectRoom={(roomId) => set({ ...filter, roomId })}
            />
          </Card>
        </div>
      )}

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2.5">
            <CardTitle>
              <CalendarCheck />
              Lịch thi theo ca
            </CardTitle>
            <Badge variant={rlImproved ? "indigo" : "success"}>
              {rlImproved && <Sparkles className="size-3" />}
              {run.algorithm} #{run.seed} · Điểm {run.finalPenalty ?? 0}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={showCharts ? "soft" : "secondary"}
              size="sm"
              aria-pressed={showCharts}
              onClick={() => setShowCharts(!showCharts)}
            >
              <PieChart />
              Biểu đồ
            </Button>

            <div
              aria-label="Chế độ hiển thị lịch"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200/85 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900/85"
            >
              <button
                type="button"
                aria-pressed={mode === "table"}
                onClick={() => setMode("table")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  mode === "table"
                    ? "bg-white text-indigo-700 shadow-2xs dark:bg-slate-800 dark:text-indigo-300"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400",
                )}
              >
                <Table2 className="size-3.5" />
                Bảng chi tiết
              </button>
              <button
                type="button"
                aria-pressed={mode === "board"}
                onClick={() => setMode("board")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  mode === "board"
                    ? "bg-white text-indigo-700 shadow-2xs dark:bg-slate-800 dark:text-indigo-300"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400",
                )}
              >
                <LayoutGrid className="size-3.5" />
                Lưới theo ngày
              </button>
            </div>

            <Button variant="secondary" size="sm" onClick={() => go("compare")}>
              <ChartNoAxesColumn />
              So sánh {batch.runs.length} lượt
            </Button>

            <Select
              aria-label="Phương án"
              className="w-auto min-w-[230px] font-medium"
              value={runs.indexOf(run)}
              onChange={(e) => update({ selected: +e.target.value })}
            >
              {runs.map((r, i) => (
                <option key={i} value={i}>
                  #{i + 1} · {r.slotsUsed} ca · Điểm {r.finalPenalty} ·{" "}
                  {r.algorithm} #{r.seed}
                </option>
              ))}
            </Select>
          </div>
        </CardHeader>

        <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200/75 bg-slate-50/55 px-5 py-3 dark:border-slate-800/80 dark:bg-slate-900/35">
          <SearchInput
            aria-label="Tìm lịch"
            placeholder="Tìm môn, giảng viên, phòng…"
            wrapperClassName="flex-1 min-w-[210px] max-w-sm"
            value={filter.query}
            onChange={(e) => set({ ...filter, query: e.target.value })}
          />
          {options(
            "slotId",
            "ca",
            slots.map((s) => s.slotId),
          )}
          {options(
            "courseId",
            "môn",
            courses.map((c) => c.courseId),
          )}
          {options(
            "roomId",
            "phòng",
            rooms.map((r) => r.roomId),
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              set({ query: "", slotId: "", courseId: "", roomId: "" })
            }
          >
            <FilterX />
            Bỏ lọc
          </Button>
        </div>

        {rows.length === 0 ? (
          <div className="p-5">
            <EmptyState title="Không có môn phù hợp bộ lọc." />
          </div>
        ) : mode === "board" ? (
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
                                  <Badge variant="neutral">
                                    {e.enrolled} SV
                                  </Badge>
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
        ) : (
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
                          {c?.requireLab && (
                            <Badge variant="sky">Phòng máy</Badge>
                          )}
                        </small>
                      </td>
                      <td
                        data-label="Phòng thi"
                        className="px-4 py-3 align-top"
                      >
                        <div className="flex flex-wrap gap-1.5">
                          {e.rooms.map((r) => {
                            const ratio =
                              r.capacity > 0
                                ? Math.min(
                                    100,
                                    Math.round(
                                      (r.allocated / r.capacity) * 100,
                                    ),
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
        )}

        <div className="border-t border-slate-200/80 bg-slate-50/60 px-5 py-4 space-y-3 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#111726]">
              <b className="block text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {rows.length}/{schedule.length}
              </b>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                môn hiển thị
              </span>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#111726]">
              <b className="block text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {new Set(rows.map((e) => e.slotId)).size}
              </b>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                ca thi
              </span>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#111726]">
              <b className="block text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {places.reduce((s, r) => s + r.allocated, 0)}
              </b>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                chỗ đã xếp
              </span>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#111726]">
              <b className="block text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {new Set(places.map((r) => r.roomId)).size}
              </b>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                phòng
              </span>
            </div>
          </div>
          <small className="block text-xs text-slate-500 dark:text-slate-400">
            CSV xuất toàn bộ phương án đang chọn, gồm cả những dòng đã lọc.
          </small>
        </div>
      </Card>
    </div>
  );
}

export function Compare({ batch }: { batch: Batch }) {
  const runs = batch.runs.filter(valid);
  return (
    <div className="space-y-5">
      <BenchmarkComparisonCharts
        runs={batch.runs}
        validRuns={runs}
        onPickValidIndex={(idx) => update({ view: "results", selected: idx })}
      />

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <div className="space-y-1">
            <CardTitle>
              <ChartNoAxesColumn />
              {runs.length}/{batch.runs.length} lượt có lịch hợp lệ
            </CardTitle>
            <CardDescription>
              Điểm phạt càng thấp càng tốt khi hai lịch dùng cùng số ca. RL chỉ
              thay lịch gốc sau khi kiểm định.
            </CardDescription>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => go(runs.length ? "results" : "review")}
          >
            <ArrowLeft />
            Quay lại
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                  {[
                    "Thuật toán",
                    "Seed",
                    "Số ca",
                    "Điểm gốc",
                    "Điểm cuối",
                    "Thời gian",
                    "Kết quả",
                    "",
                  ].map((t) => (
                    <th key={t} className="px-4 py-3 whitespace-nowrap">
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                {batch.runs.map((r, i) => {
                  const ok = valid(r);
                  const rlImproved = ok && r.optimization === "RL_APPLIED";
                  const rank = ok ? runs.indexOf(r) : -1;
                  const savedPoints =
                    rlImproved &&
                    r.baselinePenalty !== undefined &&
                    r.finalPenalty !== undefined
                      ? r.baselinePenalty - r.finalPenalty
                      : 0;
                  return (
                    <tr
                      key={i}
                      className={cn(
                        "transition-colors hover:bg-slate-50/75 dark:hover:bg-slate-800/40",
                        rank === 0 && "bg-indigo-50/35 dark:bg-indigo-500/8",
                      )}
                    >
                      <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900 dark:text-white">
                        <span className="inline-flex items-center gap-2">
                          {r.algorithm}
                          {rank === 0 && (
                            <Badge variant="indigo">Tốt nhất</Badge>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                        {r.seed}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                        {r.slotsUsed ?? "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {r.baselinePenalty ?? "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <strong className="font-bold text-slate-900 dark:text-white">
                            {r.finalPenalty ?? "—"}
                          </strong>
                          {savedPoints > 0 && (
                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              (−{savedPoints})
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {r.elapsedMs ?? 0} ms
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            rlImproved ? "indigo" : ok ? "success" : "neutral"
                          }
                        >
                          {rlImproved && <Sparkles className="size-3" />}
                          {ok
                            ? rlImproved
                              ? "RL cải thiện"
                              : "Lịch gốc"
                            : (r.reason ?? r.status)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {ok && (
                          <Button
                            size="xs"
                            variant="soft"
                            onClick={() =>
                              update({
                                view: "results",
                                selected: rank,
                              })
                            }
                          >
                            <Check />
                            Chọn
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
