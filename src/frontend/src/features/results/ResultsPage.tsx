import {
  ChartNoAxesColumn,
  CalendarCheck,
  FilterX,
  Sparkles,
  Table2,
  LayoutGrid,
  PieChart,
} from "lucide-react";
import { update, go } from "../../store/exam.store";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CardTitle,
  EmptyState,
  SearchInput,
  Select,
  cn,
} from "../../components/ui";
import { SlotLoadChart } from "./charts/SlotLoadChart";
import { RoomAndPenaltyVisual } from "./charts/RoomAndPenaltyVisual";
import { ScheduleBoard } from "./ScheduleBoard";
import { ScheduleTable } from "./ScheduleTable";
import { useResults } from "./useResults";

export function Results(props: Parameters<typeof useResults>[0]) {
  const {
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
    scheduleBoard,
    scheduleTable,
  } = useResults(props);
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
          <ScheduleBoard {...scheduleBoard} />
        ) : (
          <ScheduleTable {...scheduleTable} />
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
