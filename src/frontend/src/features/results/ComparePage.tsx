import { ChartNoAxesColumn, Check, ArrowLeft, Sparkles } from "lucide-react";
import type { Batch } from "../../../../shared/contracts";
import { update, valid, go } from "../../store/exam.store";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  cn,
} from "../../components/ui";
import { BenchmarkComparisonCharts } from "./charts/BenchmarkComparisonCharts";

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
