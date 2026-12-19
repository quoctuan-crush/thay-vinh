import { useState } from "react";
import type { Catalog, Exam } from "../../../../../shared/contracts";
import { dmy } from "../../../utils/format";
import { Badge } from "../../../components/ui/badge";
import { cn } from "../../../components/ui/cn";

interface SlotMetric {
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
