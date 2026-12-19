import { penaltyScores } from "../../../../../shared/penalty";
import { Sparkles, Zap } from "lucide-react";
import type { Catalog, Exam, Run } from "../../../../../shared/contracts";
import { Badge } from "../../../components/ui/badge";
import { cn } from "../../../components/ui/cn";

interface PenaltyBreakdownItem {
  label: string;
  weight: number;
  count: number;
  score: number;
  tone: "indigo" | "sky" | "amber" | "rose";
}

export function penaltyItems(
  run: Run,
  weights: number[],
): PenaltyBreakdownItem[] {
  if (!run.penaltyBreakdown) return [];
  const {
    adjacent: adjacentCount,
    sameDay: sameDayCount,
    extraRooms,
    extraBuildings,
  } = run.penaltyBreakdown;
  const [wAdj, wDay, wRoom, wBuilding] = weights;
  const scores = penaltyScores(run.penaltyBreakdown, weights);
  return [
    {
      label: "Sinh viên thi liền ca",
      weight: wAdj,
      count: adjacentCount,
      score: scores.adjacent,
      tone: "rose",
    },
    {
      label: "Sinh viên thi cùng ngày",
      weight: wDay,
      count: sameDayCount,
      score: scores.sameDay,
      tone: "amber",
    },
    {
      label: "Tách thêm phòng thi",
      weight: wRoom,
      count: extraRooms,
      score: scores.extraRooms,
      tone: "indigo",
    },
    {
      label: "Tách thêm tòa nhà",
      weight: wBuilding,
      count: extraBuildings,
      score: scores.extraBuildings,
      tone: "sky",
    },
  ];
}
export function RoomAndPenaltyVisual({
  catalog,
  schedule,
  run,
  weights,
  selectedRoomId,
  onSelectRoom,
}: {
  catalog: Catalog;
  schedule: Exam[];
  run: Run;
  weights: number[];
  selectedRoomId: string;
  onSelectRoom: (roomId: string) => void;
}) {
  const roomMap = new Map(catalog.rooms.map((r) => [r.roomId, r]));
  let labAllocated = 0;
  let stdAllocated = 0;
  let totalOpenedCap = 0;

  const perRoom = new Map<
    string,
    {
      slotsUsed: Set<string>;
      allocated: number;
      capacity: number;
      lab: boolean;
    }
  >();

  for (const r of catalog.rooms) {
    perRoom.set(r.roomId, {
      slotsUsed: new Set(),
      allocated: 0,
      capacity: r.capacity,
      lab: r.lab,
    });
  }

  const countedSlotRoom = new Set<string>();
  for (const exam of schedule) {
    for (const alloc of exam.rooms) {
      const meta = roomMap.get(alloc.roomId);
      const isLab = !!meta?.lab;
      if (isLab) labAllocated += alloc.allocated;
      else stdAllocated += alloc.allocated;

      const srKey = `${exam.slotId}:${alloc.roomId}`;
      if (!countedSlotRoom.has(srKey)) {
        countedSlotRoom.add(srKey);
        totalOpenedCap += alloc.capacity;
      }

      const entry = perRoom.get(alloc.roomId);
      if (entry) {
        entry.slotsUsed.add(exam.slotId);
        entry.allocated += alloc.allocated;
      }
    }
  }

  const totalAllocated = labAllocated + stdAllocated;
  const spareSeats = Math.max(0, totalOpenedCap - totalAllocated);
  const fillPct =
    totalOpenedCap > 0
      ? Math.round((totalAllocated / totalOpenedCap) * 100)
      : 0;

  const r = 38;
  const circ = 2 * Math.PI * r;
  const denom = Math.max(1, totalOpenedCap);
  const stdLen = (stdAllocated / denom) * circ;
  const labLen = (labAllocated / denom) * circ;

  const penalties = penaltyItems(run, weights);
  const maxPenaltyScore = Math.max(1, ...penalties.map((p) => p.score));

  const totalSlots = Math.max(1, catalog.slots.length);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="flex flex-col justify-between space-y-3.5 rounded-xl border border-slate-200/80 bg-slate-50/55 p-4 dark:border-slate-800 dark:bg-slate-900/45">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Hiệu suất lấp đầy ghế & Tần suất phòng
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Bấm vào phòng để lọc lịch thi của phòng đó
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative size-24 shrink-0">
            <svg
              role="img"
              aria-label={`Tỷ lệ lấp đầy ghế ${fillPct}%`}
              viewBox="0 0 100 100"
              className="size-full -rotate-90"
            >
              <circle
                cx="50"
                cy="50"
                r={r}
                fill="none"
                strokeWidth="11"
                className="stroke-slate-200 dark:stroke-slate-800"
              />
              {stdLen > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={r}
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="11"
                  strokeDasharray={`${stdLen} ${circ}`}
                  strokeDashoffset={0}
                />
              )}
              {labLen > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={r}
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="11"
                  strokeDasharray={`${labLen} ${circ}`}
                  strokeDashoffset={-stdLen}
                />
              )}
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <b className="block font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                  {fillPct}%
                </b>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                  lấp đầy
                </span>
              </div>
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <i className="size-2.5 rounded-xs bg-indigo-500" />
                Phòng thường
              </span>
              <b className="font-mono tabular-nums text-slate-900 dark:text-white">
                {stdAllocated} chỗ
              </b>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <i className="size-2.5 rounded-xs bg-sky-500" />
                Phòng máy
              </span>
              <b className="font-mono tabular-nums text-slate-900 dark:text-white">
                {labAllocated} chỗ
              </b>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <i className="size-2.5 rounded-xs bg-slate-300 dark:bg-slate-700" />
                Ghế trống dư
              </span>
              <b className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {spareSeats} chỗ
              </b>
            </div>
          </div>
        </div>

        <div className="max-h-28 space-y-1.5 overflow-y-auto pr-1">
          {[...perRoom.entries()].map(([roomId, info]) => {
            const usedCount = info.slotsUsed.size;
            const slotRatio = Math.min(
              100,
              Math.round((usedCount / totalSlots) * 100),
            );
            const isSelected = selectedRoomId === roomId;
            return (
              <button
                key={roomId}
                type="button"
                onClick={() => onSelectRoom(isSelected ? "" : roomId)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2 py-1 text-left text-xs transition-colors cursor-pointer",
                  isSelected
                    ? "bg-indigo-100/90 text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-200"
                    : "hover:bg-white dark:hover:bg-slate-800/70",
                )}
              >
                <span className="w-16 truncate font-mono font-semibold text-slate-800 dark:text-slate-200">
                  {roomId}
                </span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800">
                  <span
                    className={cn(
                      "block h-full rounded-full transition-all",
                      info.lab ? "bg-sky-500" : "bg-indigo-500",
                    )}
                    style={{ width: `${slotRatio}%` }}
                  />
                </span>
                <span className="w-16 text-right font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {usedCount}/{totalSlots} ca
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col justify-between space-y-3.5 rounded-xl border border-slate-200/80 bg-slate-50/55 p-4 dark:border-slate-800 dark:bg-slate-900/45">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Cấu trúc 4 thành phần Điểm phạt
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Điểm càng thấp lịch thi càng giãn đều và ít tách phòng
            </p>
          </div>
          <Badge
            variant={run.optimization === "RL_APPLIED" ? "indigo" : "success"}
          >
            Tổng {run.finalPenalty ?? 0} điểm
          </Badge>
        </div>

        <div className="space-y-2.5">
          {!run.penaltyBreakdown && <p>Lịch cũ chỉ lưu tổng điểm phạt.</p>}
          {penalties.map((item) => {
            const barW =
              item.score > 0
                ? Math.max(8, Math.round((item.score / maxPenaltyScore) * 100))
                : 0;
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {item.label}{" "}
                    <small className="font-mono text-slate-400">
                      (×{item.weight})
                    </small>
                  </span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {item.count} lượt ={" "}
                    <b className="text-slate-900 dark:text-white">
                      {item.score}
                    </b>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/85 dark:bg-slate-800">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      item.score === 0 && "w-0",
                      item.tone === "rose" && "bg-rose-500",
                      item.tone === "amber" && "bg-amber-500",
                      item.tone === "indigo" && "bg-indigo-500",
                      item.tone === "sky" && "bg-sky-500",
                    )}
                    style={{ width: `${barW}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {run.baselinePenalty !== undefined &&
        run.finalPenalty !== undefined &&
        run.baselinePenalty > run.finalPenalty ? (
          <div className="flex items-center justify-between rounded-xl border border-indigo-200/80 bg-indigo-50/80 px-3 py-2 text-xs text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles className="size-3.5 text-indigo-600 dark:text-indigo-400" />
              Deep RL đã tối ưu giảm điểm phạt
            </span>
            <b className="font-mono tabular-nums">
              {run.baselinePenalty} → {run.finalPenalty} (−
              {Math.round(
                ((run.baselinePenalty - run.finalPenalty) /
                  Math.max(1, run.baselinePenalty)) *
                  100,
              )}
              %)
            </b>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-200">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Zap className="size-3.5" />
              Sử dụng {run.slotsUsed ?? 0}/{catalog.slots.length} ca thi của kỳ
            </span>
            <span className="font-mono tabular-nums">
              {run.elapsedMs ?? 0} ms
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
