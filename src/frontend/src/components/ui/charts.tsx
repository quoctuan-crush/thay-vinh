import { useState } from "react";
import { Sparkles, Timer, Zap } from "lucide-react";
import type { Catalog, Exam, Run } from "../../../../shared/contracts";
import { dmy } from "../../entities/format";
import { Badge } from "./badge";
import { cn } from "./cn";

export interface SlotMetric {
  slotId: string;
  date: string;
  time: string;
  examCount: number;
  enrolled: number;
  openedCapacity: number;
  maxPossibleCapacity: number;
  roomsOpened: number;
}

export function computeSlotMetrics(
  catalog: Catalog,
  schedule: Exam[],
): SlotMetric[] {
  const bySlot = new Map<string, Exam[]>();
  for (const exam of schedule) {
    const list = bySlot.get(exam.slotId) ?? [];
    list.push(exam);
    bySlot.set(exam.slotId, list);
  }

  const staffPerRoom = Math.max(1, catalog.invigilatorsPerRoom || 1);

  return [...catalog.slots]
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .map((slot) => {
      const exams = bySlot.get(slot.slotId) ?? [];
      const enrolled = exams.reduce((s, e) => s + e.enrolled, 0);
      const uniqueRooms = new Map<string, number>();
      for (const e of exams) {
        for (const r of e.rooms) {
          uniqueRooms.set(r.roomId, r.capacity);
        }
      }
      const openedCapacity = [...uniqueRooms.values()].reduce(
        (s, c) => s + c,
        0,
      );

      const openable = catalog.rooms
        .filter((r) => r.availableSlotIds.includes(slot.slotId))
        .sort((a, b) => b.capacity - a.capacity);
      const limit = Math.min(
        slot.maxRooms,
        Math.floor(slot.invigilators / staffPerRoom),
        openable.length,
      );
      const maxPossibleCapacity = openable
        .slice(0, limit)
        .reduce((s, r) => s + r.capacity, 0);

      return {
        slotId: slot.slotId,
        date: slot.date,
        time: slot.time,
        examCount: exams.length,
        enrolled,
        openedCapacity,
        maxPossibleCapacity,
        roomsOpened: uniqueRooms.size,
      };
    });
}

export interface PenaltyBreakdownItem {
  label: string;
  weight: number;
  count: number;
  score: number;
  tone: "indigo" | "sky" | "amber" | "rose";
}

export function computePenaltyBreakdown(
  catalog: Catalog,
  schedule: Exam[],
  weights: number[],
): PenaltyBreakdownItem[] {
  const [wAdj = 3, wDay = 1, wRoom = 5, wBuilding = 2] = weights;

  const sortedSlots = [...catalog.slots].sort((a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time),
  );
  const slotMeta = new Map<string, { date: string; orderInDay: number }>();
  const dayCounters = new Map<string, number>();
  for (const s of sortedSlots) {
    const idx = dayCounters.get(s.date) ?? 0;
    slotMeta.set(s.slotId, { date: s.date, orderInDay: idx });
    dayCounters.set(s.date, idx + 1);
  }

  const courseSlot = new Map<string, string>();
  let extraRooms = 0;
  let extraBuildings = 0;

  for (const exam of schedule) {
    courseSlot.set(exam.courseId, exam.slotId);
    if (exam.rooms.length > 1) {
      extraRooms += exam.rooms.length - 1;
      const buildings = new Set(exam.rooms.map((r) => r.building));
      if (buildings.size > 1) {
        extraBuildings += buildings.size - 1;
      }
    }
  }

  const byStudent = new Map<string, string[]>();
  for (const e of catalog.enrollments) {
    if (!courseSlot.has(e.courseId)) continue;
    const list = byStudent.get(e.studentId) ?? [];
    list.push(e.courseId);
    byStudent.set(e.studentId, list);
  }

  let sameDayCount = 0;
  let adjacentCount = 0;

  for (const courseIds of byStudent.values()) {
    if (courseIds.length < 2) continue;
    for (let i = 0; i < courseIds.length; i++) {
      const sA = slotMeta.get(courseSlot.get(courseIds[i]) ?? "");
      if (!sA) continue;
      for (let j = i + 1; j < courseIds.length; j++) {
        const sB = slotMeta.get(courseSlot.get(courseIds[j]) ?? "");
        if (!sB || sA.date !== sB.date) continue;
        sameDayCount++;
        if (Math.abs(sA.orderInDay - sB.orderInDay) === 1) {
          adjacentCount++;
        }
      }
    }
  }

  return [
    {
      label: "Sinh viên thi liền ca",
      weight: wAdj,
      count: adjacentCount,
      score: wAdj * adjacentCount,
      tone: "rose",
    },
    {
      label: "Sinh viên thi cùng ngày",
      weight: wDay,
      count: sameDayCount,
      score: wDay * sameDayCount,
      tone: "amber",
    },
    {
      label: "Tách thêm phòng thi",
      weight: wRoom,
      count: extraRooms,
      score: wRoom * extraRooms,
      tone: "indigo",
    },
    {
      label: "Tách thêm tòa nhà",
      weight: wBuilding,
      count: extraBuildings,
      score: wBuilding * extraBuildings,
      tone: "sky",
    },
  ];
}

export function SlotLoadChart({
  metrics,
  selectedSlotId,
  onSelectSlot,
}: {
  metrics: SlotMetric[];
  selectedSlotId: string;
  onSelectSlot: (slotId: string) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);

  const maxSeatScale = Math.max(
    10,
    ...metrics.map((m) =>
      Math.max(m.enrolled, m.openedCapacity, m.maxPossibleCapacity),
    ),
  );

  const activeMetric =
    metrics.find((m) => m.slotId === (hovered ?? selectedSlotId)) ??
    metrics.find((m) => m.enrolled > 0) ??
    metrics[0];

  const chartH = 152;
  const padTop = 18;
  const padBottom = 34;
  const padLeft = 36;
  const colW = Math.max(
    52,
    Math.min(84, Math.floor(560 / Math.max(1, metrics.length))),
  );
  const svgW = Math.max(360, padLeft + metrics.length * colW + 16);
  const svgH = padTop + chartH + padBottom;

  const ticks = [0, 0.5, 1].map((t) => ({
    y: padTop + chartH - t * chartH,
    value: Math.round(t * maxSeatScale),
  }));

  return (
    <div className="flex flex-col justify-between space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Tải sinh viên & sức chứa theo từng Ca thi
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Bấm vào cột ca thi để lọc bảng lịch bên dưới · Cột mờ là trần ghế
            tối đa của ca
          </p>
        </div>

        <div className="flex items-center gap-3 text-[11.5px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block size-2.5 rounded-xs bg-indigo-500" />
            SV dự thi
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block size-2.5 rounded-xs bg-indigo-200 dark:bg-indigo-500/30" />
            Ghế phòng đã mở
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block size-2.5 rounded-xs border border-dashed border-slate-400 bg-slate-100 dark:border-slate-600 dark:bg-slate-800" />
            Trần ghế ca
          </span>
        </div>
      </div>

      {activeMetric && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/65">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={activeMetric.examCount > 0 ? "indigo" : "neutral"}>
              {activeMetric.slotId}
            </Badge>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {dmy(activeMetric.date)} · {activeMetric.time}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
            <span>
              <b className="text-slate-900 dark:text-white">
                {activeMetric.examCount}
              </b>{" "}
              môn
            </span>
            <span>
              <b className="text-indigo-600 dark:text-indigo-400">
                {activeMetric.enrolled}
              </b>
              /{activeMetric.openedCapacity || activeMetric.maxPossibleCapacity}{" "}
              chỗ
            </span>
            <span>
              <b className="text-slate-900 dark:text-white">
                {activeMetric.roomsOpened}
              </b>{" "}
              phòng mở
            </span>
          </div>
        </div>
      )}

      <div className="overflow-x-auto pb-1">
        <svg
          role="img"
          aria-label="Biểu đồ tải sinh viên và sức chứa theo từng ca thi"
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-[210px] min-w-full select-none"
        >
          <defs>
            <linearGradient id="slotBarFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#4f46e5" />
            </linearGradient>
            <linearGradient id="slotBarSelected" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>

          {ticks.map((tk) => (
            <g key={tk.value}>
              <line
                x1={padLeft}
                x2={svgW - 10}
                y1={tk.y}
                y2={tk.y}
                strokeDasharray={tk.value === 0 ? undefined : "3 3"}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth={1}
              />
              <text
                x={padLeft - 6}
                y={tk.y + 3.5}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
              >
                {tk.value}
              </text>
            </g>
          ))}

          {metrics.map((m, idx) => {
            const cx = padLeft + idx * colW + colW / 2;
            const barW = Math.min(34, colW - 18);
            const x = cx - barW / 2;
            const maxH = (m.maxPossibleCapacity / maxSeatScale) * chartH;
            const openH = (m.openedCapacity / maxSeatScale) * chartH;
            const enrH = (m.enrolled / maxSeatScale) * chartH;
            const isSelected = selectedSlotId === m.slotId;
            const isHover = hovered === m.slotId;

            return (
              <g
                key={m.slotId}
                className="cursor-pointer"
                onMouseEnter={() => setHovered(m.slotId)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectSlot(isSelected ? "" : m.slotId)}
              >
                <rect
                  x={cx - colW / 2 + 2}
                  y={padTop - 8}
                  width={colW - 4}
                  height={chartH + padBottom + 4}
                  rx={8}
                  className={cn(
                    "transition-opacity",
                    isSelected
                      ? "fill-indigo-500/10 opacity-100 dark:fill-indigo-400/15"
                      : isHover
                        ? "fill-slate-500/6 opacity-100 dark:fill-slate-400/10"
                        : "opacity-0",
                  )}
                />

                {maxH > 0 && (
                  <rect
                    x={x}
                    y={padTop + chartH - maxH}
                    width={barW}
                    height={maxH}
                    rx={6}
                    strokeDasharray="2.5 2.5"
                    className="fill-slate-100/85 stroke-slate-300 dark:fill-slate-800/60 dark:stroke-slate-700"
                    strokeWidth={1}
                  />
                )}

                {openH > 0 && (
                  <rect
                    x={x}
                    y={padTop + chartH - openH}
                    width={barW}
                    height={openH}
                    rx={6}
                    className="fill-indigo-200/80 dark:fill-indigo-500/28"
                  />
                )}

                {enrH > 0 && (
                  <rect
                    x={x}
                    y={padTop + chartH - enrH}
                    width={barW}
                    height={Math.max(4, enrH)}
                    rx={6}
                    fill={
                      isSelected ? "url(#slotBarSelected)" : "url(#slotBarFill)"
                    }
                  />
                )}

                <text
                  x={cx}
                  y={
                    enrH > 0
                      ? Math.max(11, padTop + chartH - enrH - 5)
                      : padTop + chartH - 5
                  }
                  textAnchor="middle"
                  className={cn(
                    "font-mono text-[10px] font-bold",
                    m.enrolled > 0
                      ? "fill-slate-700 dark:fill-slate-200"
                      : "fill-slate-400 dark:fill-slate-500",
                  )}
                >
                  {m.enrolled > 0 ? m.enrolled : "Trống"}
                </text>

                <text
                  x={cx}
                  y={padTop + chartH + 15}
                  textAnchor="middle"
                  className={cn(
                    "font-mono text-[11px] font-bold",
                    isSelected
                      ? "fill-emerald-600 dark:fill-emerald-400"
                      : "fill-slate-700 dark:fill-slate-200",
                  )}
                >
                  {m.slotId}
                </text>
                <text
                  x={cx}
                  y={padTop + chartH + 27}
                  textAnchor="middle"
                  className="fill-slate-400 dark:fill-slate-500 font-mono text-[9.5px]"
                >
                  {dmy(m.date).slice(0, 5)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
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

  const penalties = computePenaltyBreakdown(catalog, schedule, weights);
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

export function BenchmarkComparisonCharts({
  runs,
  validRuns,
  onPickValidIndex,
}: {
  runs: Run[];
  validRuns: Run[];
  onPickValidIndex: (validIdx: number) => void;
}) {
  const [metric, setMetric] = useState<"penalty" | "slots">("penalty");

  const maxPenalty = Math.max(
    1,
    ...validRuns.map((r) =>
      Math.max(r.baselinePenalty ?? 0, r.finalPenalty ?? 0),
    ),
  );
  const maxSlots = Math.max(1, ...validRuns.map((r) => r.slotsUsed ?? 0));
  const maxMs = Math.max(1, ...runs.map((r) => r.elapsedMs ?? 0));

  const chartH = 154;
  const padTop = 20;
  const padBottom = 38;
  const padLeft = 38;
  const colW = Math.max(
    64,
    Math.min(96, Math.floor(560 / Math.max(1, validRuns.length))),
  );
  const svgW = Math.max(360, padLeft + validRuns.length * colW + 16);
  const svgH = padTop + chartH + padBottom;
  const scaleMax = metric === "penalty" ? maxPenalty : maxSlots;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="space-y-3 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-2xs lg:col-span-7 dark:border-slate-800/85 dark:bg-[#111726]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Biểu đồ đối chiếu{" "}
              {metric === "penalty"
                ? "Điểm phạt Gốc vs Cuối (Deep RL)"
                : "Số ca thi sử dụng"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bấm vào cột phương án bất kỳ để mở chi tiết lịch thi đó
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/85 bg-slate-100/80 p-1 text-xs dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setMetric("penalty")}
              className={cn(
                "rounded-lg px-2.5 py-1 font-medium cursor-pointer",
                metric === "penalty"
                  ? "bg-white text-indigo-700 shadow-2xs dark:bg-slate-800 dark:text-indigo-300"
                  : "text-slate-600 dark:text-slate-400",
              )}
            >
              Điểm phạt
            </button>
            <button
              type="button"
              onClick={() => setMetric("slots")}
              className={cn(
                "rounded-lg px-2.5 py-1 font-medium cursor-pointer",
                metric === "slots"
                  ? "bg-white text-indigo-700 shadow-2xs dark:bg-slate-800 dark:text-indigo-300"
                  : "text-slate-600 dark:text-slate-400",
              )}
            >
              Số ca dùng
            </button>
          </div>
        </div>

        {validRuns.length === 0 ? (
          <p className="py-10 text-center text-xs text-slate-500">
            Chưa có lượt chạy nào sinh được lịch hợp lệ để vẽ biểu đồ điểm phạt.
          </p>
        ) : (
          <>
            {metric === "penalty" && (
              <div className="flex items-center gap-4 text-[11.5px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <i className="inline-block size-2.5 rounded-xs bg-slate-300 dark:bg-slate-600" />
                  Điểm gốc (Baseline)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="inline-block size-2.5 rounded-xs bg-indigo-500" />
                  Điểm cuối (Sau tối ưu)
                </span>
              </div>
            )}

            <div className="overflow-x-auto pb-1">
              <svg
                role="img"
                aria-label="Biểu đồ cột so sánh các phương án xếp lịch"
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="h-[214px] min-w-full select-none"
              >
                {[0, 0.5, 1].map((t) => {
                  const y = padTop + chartH - t * chartH;
                  const val = Math.round(t * scaleMax);
                  return (
                    <g key={t}>
                      <line
                        x1={padLeft}
                        x2={svgW - 10}
                        y1={y}
                        y2={y}
                        strokeDasharray={t === 0 ? undefined : "3 3"}
                        className="stroke-slate-200 dark:stroke-slate-800"
                      />
                      <text
                        x={padLeft - 6}
                        y={y + 3.5}
                        textAnchor="end"
                        className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {validRuns.map((r, idx) => {
                  const cx = padLeft + idx * colW + colW / 2;
                  const isBest = idx === 0;

                  if (metric === "slots") {
                    const val = r.slotsUsed ?? 0;
                    const h = (val / scaleMax) * chartH;
                    const w = Math.min(30, colW - 22);
                    return (
                      <g
                        key={`${r.algorithm}-${r.seed}-${idx}`}
                        className="cursor-pointer"
                        onClick={() => onPickValidIndex(idx)}
                      >
                        <rect
                          x={cx - w / 2}
                          y={padTop + chartH - h}
                          width={w}
                          height={Math.max(4, h)}
                          rx={6}
                          className={
                            isBest
                              ? "fill-emerald-500"
                              : "fill-indigo-500 hover:fill-indigo-400"
                          }
                        />
                        <text
                          x={cx}
                          y={padTop + chartH - h - 5}
                          textAnchor="middle"
                          className="fill-slate-700 dark:fill-slate-200 font-mono text-[10px] font-bold"
                        >
                          {val} ca
                        </text>
                        <text
                          x={cx}
                          y={padTop + chartH + 15}
                          textAnchor="middle"
                          className="fill-slate-800 dark:fill-slate-200 font-mono text-[10.5px] font-bold"
                        >
                          {r.algorithm}
                        </text>
                        <text
                          x={cx}
                          y={padTop + chartH + 28}
                          textAnchor="middle"
                          className="fill-slate-400 dark:fill-slate-500 font-mono text-[9.5px]"
                        >
                          #{r.seed}
                        </text>
                      </g>
                    );
                  }

                  const baseVal = r.baselinePenalty ?? r.finalPenalty ?? 0;
                  const finalVal = r.finalPenalty ?? 0;
                  const baseH = (baseVal / scaleMax) * chartH;
                  const finalH = (finalVal / scaleMax) * chartH;
                  const pairW = Math.min(16, Math.floor((colW - 20) / 2));

                  return (
                    <g
                      key={`${r.algorithm}-${r.seed}-${idx}`}
                      className="cursor-pointer group"
                      onClick={() => onPickValidIndex(idx)}
                    >
                      <rect
                        x={cx - pairW - 1.5}
                        y={padTop + chartH - baseH}
                        width={pairW}
                        height={Math.max(3, baseH)}
                        rx={4}
                        className="fill-slate-300 dark:fill-slate-700"
                      />
                      <rect
                        x={cx + 1.5}
                        y={padTop + chartH - finalH}
                        width={pairW}
                        height={Math.max(3, finalH)}
                        rx={4}
                        className={
                          r.optimization === "RL_APPLIED"
                            ? "fill-indigo-600 dark:fill-indigo-400"
                            : isBest
                              ? "fill-emerald-500"
                              : "fill-indigo-500"
                        }
                      />
                      <text
                        x={cx + 1.5 + pairW / 2}
                        y={Math.max(11, padTop + chartH - finalH - 5)}
                        textAnchor="middle"
                        className="fill-slate-800 dark:fill-slate-100 font-mono text-[10px] font-bold"
                      >
                        {finalVal}
                      </text>
                      <text
                        x={cx}
                        y={padTop + chartH + 15}
                        textAnchor="middle"
                        className="fill-slate-800 dark:fill-slate-200 font-mono text-[10.5px] font-bold"
                      >
                        {r.algorithm}
                      </text>
                      <text
                        x={cx}
                        y={padTop + chartH + 28}
                        textAnchor="middle"
                        className="fill-slate-400 dark:fill-slate-500 font-mono text-[9.5px]"
                      >
                        #{r.seed}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </>
        )}
      </div>

      <div className="flex flex-col justify-between space-y-3 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-2xs lg:col-span-5 dark:border-slate-800/85 dark:bg-[#111726]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <Timer className="size-4 text-indigo-500" />
              Thời gian giải từng lượt (ms)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Đối chiếu tốc độ hội tụ giữa {runs.length} lượt chạy
            </p>
          </div>
        </div>

        <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
          {runs.map((r, idx) => {
            const ms = r.elapsedMs ?? 0;
            const pct = Math.max(4, Math.round((ms / maxMs) * 100));
            const validIdx = validRuns.indexOf(r);
            const ok = validIdx >= 0;
            return (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    disabled={!ok}
                    onClick={() => ok && onPickValidIndex(validIdx)}
                    className={cn(
                      "font-mono font-semibold",
                      ok
                        ? "text-slate-800 hover:text-indigo-600 cursor-pointer dark:text-slate-200 dark:hover:text-indigo-400"
                        : "text-slate-400 cursor-default",
                    )}
                  >
                    {r.algorithm} #{r.seed}
                  </button>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {ms} ms
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      !ok
                        ? "bg-slate-400 dark:bg-slate-600"
                        : r.optimization === "RL_APPLIED"
                          ? "bg-gradient-to-r from-indigo-500 to-violet-500"
                          : "bg-emerald-500",
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span>
            Trung bình:{" "}
            <b className="font-mono text-slate-800 dark:text-slate-200">
              {runs.length
                ? Math.round(
                    runs.reduce((s, r) => s + (r.elapsedMs ?? 0), 0) /
                      runs.length,
                  )
                : 0}{" "}
              ms
            </b>
          </span>
          <span>
            Nhanh nhất:{" "}
            <b className="font-mono text-emerald-600 dark:text-emerald-400">
              {runs.length ? Math.min(...runs.map((r) => r.elapsedMs ?? 0)) : 0}{" "}
              ms
            </b>
          </span>
        </div>
      </div>
    </div>
  );
}
