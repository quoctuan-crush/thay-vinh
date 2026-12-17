import { useShallow } from "zustand/react/shallow";
import { useMemo, useState } from "react";
import {
  SlidersHorizontal,
  ArrowLeft,
  Cpu,
  ListChecks,
  CircleCheckBig,
  BrainCircuit,
  Check,
  Network,
} from "lucide-react";
import { algorithms } from "../types/catalog";
import { update, useDesk, go } from "../entities/store";
import { parseSeeds, plain } from "../entities/format";
import type { Catalog, Config } from "../../../shared/contracts";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  FieldLabel,
  Input,
  InsetPanel,
  cn,
} from "../components/ui";

const algoGroups: Record<string, string> = {
  DSATUR: "Tham lam",
  WP: "Tham lam",
  FF: "Tham lam",
  BF: "Tham lam",
  TABU: "Cục bộ",
  SA: "Cục bộ",
  GA: "Quần thể",
  ACO: "Quần thể",
  EXACT: "Chính xác",
};

function summarizeCatalog(catalog: Catalog) {
  const adj = new Map<string, Set<string>>();
  for (const c of catalog.courses) adj.set(c.courseId, new Set());
  const connect = (a: string, b: string) => {
    if (a !== b && adj.has(a) && adj.has(b)) {
      adj.get(a)!.add(b);
      adj.get(b)!.add(a);
    }
  };
  for (const c of catalog.courses) {
    for (const other of c.conflictIds) connect(c.courseId, other);
  }
  const byStu = new Map<string, string[]>();
  for (const e of catalog.enrollments) {
    const list = byStu.get(e.studentId) ?? [];
    for (const prev of list) connect(prev, e.courseId);
    list.push(e.courseId);
    byStu.set(e.studentId, list);
  }
  const byLec = new Map<string, string[]>();
  for (const c of catalog.courses) {
    const key = c.lecturer ? plain(c.lecturer.trim()) : "";
    if (!key) continue;
    const list = byLec.get(key) ?? [];
    for (const prev of list) connect(prev, c.courseId);
    list.push(c.courseId);
    byLec.set(key, list);
  }
  let edges = 0;
  for (const s of adj.values()) edges += s.size;
  edges = Math.floor(edges / 2);

  const labCourses = catalog.courses.filter((c) => c.requireLab).length;
  const labRooms = catalog.rooms.filter((r) => r.lab).length;
  const totalSeats = catalog.courses.reduce((s, c) => s + c.enrolled, 0);

  return { edges, labCourses, labRooms, totalSeats };
}

export function Review({
  ready,
  version,
}: {
  ready: boolean;
  version?: string;
}) {
  const { prepared, config, seeds, progress, busy, batch } = useDesk(
    useShallow(({ prepared, config, seeds, progress, busy, batch }) => ({
      prepared,
      config,
      seeds,
      progress,
      busy,
      batch,
    })),
  );
  const [advanced, setAdvanced] = useState(false);
  const seedCount = parseSeeds(seeds)?.length ?? 0;
  const count = config.algorithms.length * seedCount;

  const summary = useMemo(
    () => (prepared ? summarizeCatalog(prepared) : null),
    [prepared],
  );

  function patch(changes: Partial<Config>) {
    update({ config: { ...config, ...changes } });
  }

  if (!prepared || !summary) return null;

  const pct =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.finished / progress.total) * 100))
      : 0;

  return (
    <div className="space-y-5">
      {progress && (
        <Card
          role="status"
          className="border-indigo-300/80 bg-gradient-to-r from-indigo-50/70 via-white to-sky-50/60 p-5 dark:border-indigo-500/40 dark:from-indigo-950/35 dark:via-[#111726] dark:to-sky-950/25"
        >
          <div className="mb-2.5 flex items-center justify-between gap-3 text-sm">
            <b className="font-semibold text-slate-900 dark:text-white">
              {progress.message}
            </b>
            <Badge variant="indigo">
              {progress.finished}/{progress.total}
            </Badge>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-500 to-sky-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <progress
            max={progress.total}
            value={progress.finished}
            className="sr-only"
          />
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-slate-800">
            <CardTitle>
              <Cpu />
              Thuật toán xếp lịch
            </CardTitle>
            <Badge variant="indigo">{config.algorithms.length} đã chọn</Badge>
          </CardHeader>
          <CardContent className="pt-5">
            <fieldset
              disabled={busy}
              className="m-0 grid min-w-0 grid-cols-1 gap-2.5 border-0 p-0 sm:grid-cols-2"
            >
              {algorithms.map(([key, desc]) => {
                const checked = config.algorithms.includes(key);
                return (
                  <label
                    key={key}
                    className={cn(
                      "group flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-all duration-150 select-none",
                      checked
                        ? "border-indigo-400/90 bg-indigo-50/55 shadow-2xs ring-1 ring-inset ring-indigo-500/15 dark:border-indigo-500/50 dark:bg-indigo-500/12 dark:ring-indigo-400/20"
                        : "border-slate-200/85 bg-slate-50/40 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/40 dark:hover:border-slate-700 dark:hover:bg-slate-800/50",
                    )}
                  >
                    <Checkbox
                      className="mt-0.5"
                      checked={checked}
                      onChange={(e) =>
                        patch({
                          algorithms: e.target.checked
                            ? [...config.algorithms, key]
                            : config.algorithms.filter((k) => k !== key),
                        })
                      }
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <b className="font-mono text-xs font-bold tracking-wide text-slate-900 dark:text-white">
                          {key}
                        </b>
                        <span className="rounded-md bg-slate-200/65 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          {algoGroups[key]}
                        </span>
                      </div>
                      <span className="block text-xs leading-snug text-slate-500 dark:text-slate-400">
                        {desc}
                      </span>
                    </div>
                  </label>
                );
              })}
            </fieldset>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-slate-800">
            <CardTitle>
              <CircleCheckBig />
              Dữ liệu đã kiểm tra
            </CardTitle>
            <Badge variant="success">Đạt kiểm định</Badge>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {(
                [
                  [prepared.courses.length, "môn"],
                  [prepared.slots.length, "ca"],
                  [prepared.rooms.length, "phòng"],
                  [summary.edges, "xung đột"],
                ] as const
              ).map(([n, t]) => (
                <div
                  key={t}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-center dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <b className="block text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                    {n}
                  </b>
                  <span className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                    {t}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 rounded-xl border border-emerald-200/75 bg-emerald-50/50 p-3 text-xs text-emerald-900 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-200">
              <div className="flex items-center gap-2 font-medium">
                <Check className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>
                  {summary.totalSeats.toLocaleString("vi-VN")} lượt dự thi ·{" "}
                  {prepared.invigilatorsPerRoom} giám thị / phòng
                </span>
              </div>
              <div className="flex items-center gap-2 font-medium">
                <Network className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>
                  Đồ thị {prepared.courses.length} đỉnh · {summary.edges} cạnh
                  xung đột
                  {summary.labCourses > 0
                    ? ` · ${summary.labCourses} môn phòng máy (${summary.labRooms} phòng)`
                    : ""}
                </span>
              </div>
            </div>

            <InsetPanel className="space-y-1.5">
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <ListChecks className="size-4 text-indigo-500" />
                {count} lượt chạy
              </h3>
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-300">
                {config.algorithms.length} thuật toán × {seedCount} seed
              </p>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Ưu tiên lịch hợp lệ dùng ít ca nhất, sau đó xét điểm phạt và
                thời gian.
              </p>
            </InsetPanel>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() => go("courses")}
              >
                <ArrowLeft />
                Sửa dữ liệu
              </Button>
              <Button
                variant="soft"
                size="sm"
                id="rev-toggle-adv"
                aria-expanded={advanced}
                onClick={() => setAdvanced(!advanced)}
              >
                <SlidersHorizontal />
                Nâng cao
              </Button>
            </div>

            {advanced && (
              <fieldset
                disabled={busy}
                className="m-0 min-w-0 space-y-4 rounded-xl border border-slate-200/85 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/55"
              >
                <div className="space-y-1 rounded-xl border border-indigo-200/70 bg-white p-3 dark:border-indigo-500/25 dark:bg-slate-900">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-900 dark:text-white">
                    <Checkbox
                      id="adv-rl"
                      disabled={!ready}
                      checked={ready && config.enableRl}
                      onChange={(e) => patch({ enableRl: e.target.checked })}
                    />
                    <BrainCircuit className="size-4 text-indigo-600 dark:text-indigo-400" />
                    Tối ưu bằng Deep RL
                  </label>
                  <small className="block pl-6.5 text-xs text-slate-500 dark:text-slate-400">
                    {ready
                      ? "Double DQN · TensorFlow.js · " + version
                      : "Chưa nạp được mô hình. Bộ giải vẫn hoạt động."}
                  </small>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <FieldLabel>
                    Seed
                    <Input
                      id="adv-seeds"
                      className="font-mono text-xs"
                      value={seeds}
                      onChange={(e) => update({ seeds: e.target.value })}
                    />
                  </FieldLabel>
                  <FieldLabel>
                    Giây / lượt
                    <Input
                      type="number"
                      id="adv-limit"
                      min={1}
                      max={60}
                      value={config.limitMs / 1000}
                      onChange={(e) =>
                        patch({
                          limitMs: Math.round(1000 * Number(e.target.value)),
                        })
                      }
                    />
                  </FieldLabel>
                  <FieldLabel>
                    Bước RL
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={config.maxRlSteps}
                      onChange={(e) => patch({ maxRlSteps: +e.target.value })}
                    />
                  </FieldLabel>
                </div>

                <div className="space-y-2.5 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Trọng số điểm phạt
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      "Cộng thêm khi liền ca",
                      "Cùng ngày (kể cả liền ca)",
                      "Thêm phòng",
                      "Thêm tòa",
                    ].map((title, i) => (
                      <FieldLabel key={title}>
                        {title}
                        <Input
                          type="number"
                          min={0}
                          value={config.weights[i]}
                          onChange={(e) =>
                            patch({
                              weights: config.weights.map((w, j) =>
                                i === j ? +e.target.value : w,
                              ),
                            })
                          }
                        />
                      </FieldLabel>
                    ))}
                  </div>
                </div>
              </fieldset>
            )}

            {batch?.status === "FAILED" && (
              <Button
                variant="dangerSoft"
                className="w-full"
                onClick={() => go("compare")}
              >
                Xem lý do từng lượt
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
