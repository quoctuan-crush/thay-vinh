import { useState } from "react";
import { Timer } from "lucide-react";
import type { Run } from "../../../../../shared/contracts";
import { cn } from "../../../components/ui/cn";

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
