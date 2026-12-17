import { useShallow } from "zustand/react/shallow";
import {
  useState,
  useEffect,
  useEffectEvent,
  useRef,
  useLayoutEffect,
  useMemo,
} from "react";
import {
  Plus,
  Trash2,
  CalendarDays,
  Users,
  ArrowRight,
  Table2,
  X,
  ShieldCheck,
  ShieldAlert,
  TriangleAlert,
  LocateFixed,
} from "lucide-react";
import {
  current,
  edit,
  emptyCourse,
  emptyRoom,
  update,
  useDesk,
} from "../entities/store";
import { splitCodes } from "../entities/format";
import { inspectDraft, type DraftIssue } from "../entities/diagnostics";
import { labels, editors, type EditorView } from "../types/catalog";
import { navigate } from "../hooks/useExam";
import { Planner } from "../components/Planner";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  IconTile,
  Input,
  InsetPanel,
  SearchInput,
  Textarea,
  cn,
} from "../components/ui";

const fields = {
  courses: [
    ["courseId", "Mã môn"],
    ["name", "Tên môn"],
    ["enrolled", "Sĩ số"],
    ["lecturer", "Giảng viên"],
    ["durationMinutes", "Số phút"],
    ["requireLab", "Phòng máy"],
    ["allowedSlotIds", "Ca cho phép"],
    ["conflictIds", "Môn xung đột"],
  ],
  slots: [
    ["slotId", "Mã ca"],
    ["date", "Ngày thi"],
    ["time", "Giờ bắt đầu"],
    ["invigilators", "Giám thị"],
    ["maxRooms", "Phòng tối đa"],
  ],
  rooms: [
    ["roomId", "Mã phòng"],
    ["building", "Tòa nhà"],
    ["capacity", "Số chỗ"],
    ["lab", "Phòng máy"],
    ["availableSlotIds", "Ca mở phòng"],
  ],
} as const;

const monoKeys = new Set([
  "courseId",
  "enrolled",
  "durationMinutes",
  "allowedSlotIds",
  "conflictIds",
  "slotId",
  "date",
  "time",
  "invigilators",
  "maxRooms",
  "roomId",
  "capacity",
  "availableSlotIds",
]);

export function Editor({
  tab,
  startPlanning,
  onPlanOpened,
}: {
  tab: EditorView;
  startPlanning: boolean;
  onPlanOpened: () => void;
}) {
  const {
    draft,
    busy,
    row: selected,
    error,
  } = useDesk(
    useShallow(({ draft, busy, row, error }) => ({ draft, busy, row, error })),
  );
  const rows = draft[tab];
  const index = Math.min(selected, Math.max(0, rows.length - 1));
  const [tools, toggle] = useState(startPlanning);
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditScope, setAuditScope] = useState<"tab" | "all">("all");
  const [onlyIssues, setOnlyIssues] = useState(false);

  useEffect(() => {
    if (startPlanning) onPlanOpened();
  }, [startPlanning, onPlanOpened]);

  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const table = useRef<HTMLTableSectionElement>(null);
  const focusNewRow = useRef(false);

  const health = useMemo(() => inspectDraft(draft), [draft]);
  const tabRowIssuesCount = useMemo(
    () =>
      rows.reduce(
        (n, _, idx) => n + (health.rowMap.has(`${tab}:${idx}`) ? 1 : 0),
        0,
      ),
    [rows, health.rowMap, tab],
  );

  const filtered = useMemo(
    () =>
      rows
        .map((row, i) => ({ row, i }))
        .filter(({ row, i }) => {
          if (onlyIssues && !health.rowMap.has(`${tab}:${i}`)) return false;
          if (!filter.trim()) return true;
          return Object.values(row)
            .join(" ")
            .toLowerCase()
            .includes(filter.trim().toLowerCase());
        }),
    [rows, filter, onlyIssues, health.rowMap, tab],
  );
  const last = Math.max(0, Math.ceil(filtered.length / 50) - 1);
  const start = Math.min(page, last) * 50;

  useEffect(() => {
    if (error) {
      setFilter("");
      setOnlyIssues(false);
      setPage(Math.floor(selected / 50));
    }
  }, [error, selected]);

  const shortcut = useEffectEvent((e: KeyboardEvent) => {
    if (
      document.querySelector("dialog[open]") ||
      busy ||
      e.defaultPrevented ||
      e.repeat ||
      e.isComposing
    )
      return;
    if (e.key === "Escape") toggle(false);
    if (e.key === "Insert") {
      e.preventDefault();
      add();
    }
    if (e.key === "F4" && tab === "courses" && rows.length && !e.altKey) {
      e.preventDefault();
      toggle((open) => !open);
    }
  });

  useEffect(() => {
    const key = (e: KeyboardEvent) => shortcut(e);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  useLayoutEffect(() => {
    if (!focusNewRow.current) return;
    focusNewRow.current = false;
    table.current?.rows[table.current.rows.length - 1]
      ?.querySelector("input")
      ?.focus();
  }, [rows.length]);

  function add() {
    if (busy) return;
    if (tab === "courses") edit({ courses: [...draft.courses, emptyCourse()] });
    else if (tab === "rooms") edit({ rooms: [...draft.rooms, emptyRoom()] });
    else {
      const prev = draft.slots.at(-1);
      let n = rows.length + 1;
      while (draft.slots.some((s) => s.slotId === "C" + n)) n++;
      edit({
        slots: [
          ...draft.slots,
          {
            slotId: "C" + n,
            date: prev?.date ?? "",
            time: "",
            invigilators: prev?.invigilators ?? "6",
            maxRooms: prev?.maxRooms ?? "3",
          },
        ],
      });
    }
    update({ row: rows.length });
    setFilter("");
    setOnlyIssues(false);
    setPage(Math.floor(rows.length / 50));
    focusNewRow.current = true;
  }

  function replace(i: number, patch: Record<string, string | boolean>) {
    const list = current().draft[tab];
    edit({ [tab]: list.map((r, k) => (i === k ? { ...r, ...patch } : r)) });
  }

  function focusIssue(issue: DraftIssue) {
    const targetRow = issue.row ?? 0;
    update({ row: targetRow });
    if (issue.view !== tab) {
      navigate(issue.view);
      return;
    }
    setFilter("");
    setOnlyIssues(false);
    setPage(Math.floor(targetRow / 50));
  }

  const course = draft.courses[index];
  const auditIssues =
    auditScope === "tab"
      ? health.issues.filter((i) => i.view === tab)
      : health.issues;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
        <div
          aria-label="Các bảng dữ liệu"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/85 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900/85"
        >
          {editors.map((key) => {
            const active = tab === key;
            const counts = health.byView[key];
            const hasRowData = draft[key].length > 0;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => navigate(key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium tabular-nums transition-all cursor-pointer",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40",
                  active
                    ? "bg-white text-indigo-700 shadow-2xs ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-indigo-300 dark:ring-slate-700"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100",
                )}
              >
                <span>
                  {labels[key]} · {draft[key].length}
                </span>
                {hasRowData && counts.errors > 0 && (
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-rose-500"
                  />
                )}
                {hasRowData && counts.errors === 0 && counts.warnings > 0 && (
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-amber-500"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={
              health.errorCount > 0 && draft.courses.length > 0
                ? "dangerSoft"
                : "secondary"
            }
            aria-expanded={auditOpen}
            onClick={() => setAuditOpen(!auditOpen)}
          >
            {health.errorCount > 0 ? (
              <ShieldAlert className="text-rose-600 dark:text-rose-400" />
            ) : health.warningCount > 0 ? (
              <TriangleAlert className="text-amber-600 dark:text-amber-400" />
            ) : (
              <ShieldCheck className="text-emerald-600 dark:text-emerald-400" />
            )}
            <span>
              {health.errorCount > 0
                ? `Rà soát · ${health.errorCount} lỗi`
                : health.warningCount > 0
                  ? `Rà soát · ${health.warningCount} lưu ý`
                  : "Dữ liệu hợp lệ"}
            </span>
          </Button>

          {tab === "courses" && (
            <Button
              id="roster"
              variant="secondary"
              size="sm"
              aria-expanded={tools}
              disabled={busy || !rows.length}
              onClick={() => toggle(!tools)}
            >
              <Users />
              Sinh viên · F4
            </Button>
          )}
          {tab === "slots" && (
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              aria-expanded={tools}
              onClick={() => toggle(!tools)}
            >
              <CalendarDays />
              Tạo nhiều ca
            </Button>
          )}
          <Button
            variant="soft"
            size="sm"
            id="btn-add-row"
            onClick={add}
            disabled={busy}
          >
            <Plus />
            Thêm dòng
          </Button>
        </div>
      </div>

      {auditOpen && (
        <section
          aria-label="Bảng kiểm tra sai sót dữ liệu"
          className="border-b border-slate-200/80 bg-slate-50/75 px-5 py-4 space-y-3.5 dark:border-slate-800 dark:bg-slate-900/55"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <strong className="text-sm font-semibold text-slate-900 dark:text-white">
                Trung tâm kiểm định chéo 3 bảng
              </strong>
              <Badge variant="indigo">
                {health.stats.conflictEdges} cạnh xung đột
              </Badge>
              <Badge variant="sky">
                Tối đa {health.stats.maxSlotSeats} ghế / ca
              </Badge>
              {health.stats.labCourses > 0 && (
                <Badge variant={health.stats.labRooms > 0 ? "success" : "rose"}>
                  {health.stats.labCourses} môn phòng máy ·{" "}
                  {health.stats.labRooms} phòng máy
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/85 bg-white p-0.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setAuditScope("all")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer",
                    auditScope === "all"
                      ? "bg-indigo-600 text-white dark:bg-indigo-500"
                      : "text-slate-600 dark:text-slate-400",
                  )}
                >
                  cả 3 bảng ({health.issues.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAuditScope("tab")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer",
                    auditScope === "tab"
                      ? "bg-indigo-600 text-white dark:bg-indigo-500"
                      : "text-slate-600 dark:text-slate-400",
                  )}
                >
                  {labels[tab]} (
                  {health.byView[tab].errors + health.byView[tab].warnings})
                </button>
              </div>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => navigate("audit")}
              >
                Mở trạm kiểm tra đầy đủ
                <ArrowRight />
              </Button>
              <Button
                variant="ghost"
                size="iconSm"
                aria-label="Đóng rà soát"
                onClick={() => setAuditOpen(false)}
              >
                <X />
              </Button>
            </div>
          </div>

          {auditIssues.length === 0 ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
              <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              Không phát hiện lỗi hay cảnh báo nào. Dữ liệu đã sẵn sàng để
              chuyển sang bước xếp lịch.
            </div>
          ) : (
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {auditIssues.map((iss) => (
                <div
                  key={iss.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/85 bg-white px-3.5 py-2.5 text-xs shadow-2xs dark:border-slate-800 dark:bg-[#111726]"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={iss.severity === "error" ? "rose" : "warning"}
                      >
                        {iss.severity === "error" ? "Lỗi chặn" : "Lưu ý"}
                      </Badge>
                      <Badge variant="neutral">{labels[iss.view]}</Badge>
                      <strong className="font-semibold text-slate-900 dark:text-slate-100">
                        {iss.title}
                      </strong>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {iss.message}
                    </p>
                  </div>
                  <Button
                    size="xs"
                    variant={
                      iss.severity === "error" ? "dangerSoft" : "secondary"
                    }
                    onClick={() => focusIssue(iss)}
                  >
                    <LocateFixed />
                    {iss.row !== undefined
                      ? `Đến dòng ${iss.row + 1}`
                      : `Mở ${labels[iss.view]}`}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/75 bg-slate-50/55 px-5 py-3 text-xs text-slate-500 dark:border-slate-800/80 dark:bg-slate-900/35 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            placeholder="Tìm trong bảng…"
            aria-label="Tìm trong bảng"
            value={filter}
            wrapperClassName="w-60 sm:w-64"
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(0);
            }}
          />
          {tabRowIssuesCount > 0 && (
            <button
              type="button"
              aria-pressed={onlyIssues}
              onClick={() => {
                setOnlyIssues(!onlyIssues);
                setPage(0);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                onlyIssues
                  ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/45 dark:bg-rose-500/15 dark:text-rose-200"
                  : "border-slate-200/90 bg-white text-slate-600 hover:border-rose-300 hover:text-rose-600 dark:border-slate-700/85 dark:bg-slate-900 dark:text-slate-300",
              )}
            >
              <ShieldAlert className="size-3.5" />
              Chỉ dòng cần sửa ({tabRowIssuesCount})
            </button>
          )}
          {tab === "rooms" && (
            <label className="inline-flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
              <span>Giám thị / phòng</span>
              <Input
                disabled={busy}
                className="w-20 h-8 text-center font-mono"
                type="number"
                min={1}
                value={draft.invigilatorsPerRoom}
                onChange={(e) => edit({ invigilatorsPerRoom: +e.target.value })}
              />
            </label>
          )}
        </div>
        <span>
          {tab === "slots"
            ? "dd/mm/yyyy · Từ 2 đến 6 ca mỗi ngày"
            : "Để trống cột ca để dùng mọi ca. Tách các mã bằng dấu phẩy."}
        </span>
      </div>

      <fieldset disabled={busy} className="m-0 min-w-0 border-0 p-0">
        {tools && tab === "slots" && (
          <div className="border-b border-slate-200/75 px-5 py-4 dark:border-slate-800">
            <Planner close={() => toggle(false)} />
          </div>
        )}

        {tools && course && tab === "courses" && (
          <div className="border-b border-slate-200/75 px-5 py-4 dark:border-slate-800">
            <InsetPanel className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Danh sách sinh viên ·{" "}
                  <span className="text-indigo-600 dark:text-indigo-400">
                    {course.name || "Dòng " + (index + 1)}
                  </span>
                </h3>
                <Button
                  variant="ghost"
                  size="iconSm"
                  aria-label="Đóng danh sách sinh viên"
                  onClick={() => toggle(false)}
                >
                  <X />
                </Button>
              </div>
              <Textarea
                rows={3}
                aria-label="Mã sinh viên"
                className="font-mono text-xs"
                value={course.studentIds}
                onChange={(e) => replace(index, { studentIds: e.target.value })}
              />
              <div className="flex justify-end">
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() =>
                    replace(index, {
                      enrolled: String(splitCodes(course.studentIds).length),
                    })
                  }
                >
                  Đặt sĩ số theo {splitCodes(course.studentIds).length} mã
                </Button>
              </div>
            </InsetPanel>
          </div>
        )}

        {filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                  <th className="w-11 px-3 py-2.5 text-center">#</th>
                  {fields[tab].map(([key, label]) => (
                    <th
                      key={key}
                      className={cn(
                        "px-2.5 py-2.5 whitespace-nowrap",
                        (key === "requireLab" || key === "lab") &&
                          "text-center",
                      )}
                    >
                      {label}
                    </th>
                  ))}
                  <th className="w-11 px-2 py-2.5" aria-label="Thao tác" />
                </tr>
              </thead>
              <tbody
                ref={table}
                className="divide-y divide-slate-200/65 dark:divide-slate-800/75"
              >
                {filtered.slice(start, start + 50).map(({ row, i }) => {
                  const active = index === i;
                  const rowIssues = health.rowMap.get(`${tab}:${i}`);
                  const rowHasError = rowIssues?.some(
                    (x) => x.severity === "error",
                  );
                  const rowHasWarn =
                    !rowHasError &&
                    rowIssues?.some((x) => x.severity === "warning");
                  const rowTooltip = rowIssues
                    ?.map((x) => x.message)
                    .join(" • ");

                  return (
                    <tr
                      key={i}
                      onFocus={() => update({ row: i })}
                      className={cn(
                        "transition-colors",
                        active
                          ? "bg-indigo-50/45 dark:bg-indigo-500/10"
                          : rowHasError
                            ? "bg-rose-50/25 hover:bg-rose-50/45 dark:bg-rose-500/5 dark:hover:bg-rose-500/10"
                            : "hover:bg-slate-50/70 dark:hover:bg-slate-800/35",
                      )}
                    >
                      <td className="px-2 py-1.5 text-center">
                        <button
                          type="button"
                          title={rowTooltip}
                          onClick={() => {
                            update({ row: i });
                            if (tab === "courses") toggle(true);
                          }}
                          className={cn(
                            "inline-grid size-7 place-items-center rounded-lg font-mono text-xs font-semibold tabular-nums cursor-pointer transition-colors",
                            active
                              ? "bg-indigo-600 text-white dark:bg-indigo-500"
                              : rowHasError
                                ? "bg-rose-100 text-rose-700 ring-1 ring-inset ring-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/40"
                                : rowHasWarn
                                  ? "bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/40"
                                  : "text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200",
                          )}
                        >
                          {i + 1}
                        </button>
                      </td>
                      {fields[tab].map(([key, label]) => {
                        const value = (row as Record<string, string | boolean>)[
                          key
                        ];
                        const aria = label + " dòng " + (i + 1);
                        const wide = key === "name" || key === "lecturer";
                        const shortNum =
                          key === "enrolled" ||
                          key === "durationMinutes" ||
                          key === "invigilators" ||
                          key === "maxRooms" ||
                          key === "capacity";
                        const cellIssue = health.cellMap.get(
                          `${tab}:${i}:${key}`,
                        );
                        const isCellErr = cellIssue?.severity === "error";
                        const isCellWarn = cellIssue?.severity === "warning";

                        return (
                          <td
                            key={key}
                            className={cn(
                              "px-1.5 py-1.5",
                              typeof value === "boolean" && "text-center",
                            )}
                          >
                            {typeof value === "boolean" ? (
                              <Checkbox
                                aria-label={aria}
                                title={cellIssue?.message}
                                checked={value}
                                onChange={(e) =>
                                  replace(i, { [key]: e.target.checked })
                                }
                              />
                            ) : (
                              <input
                                aria-label={aria}
                                title={cellIssue?.message}
                                value={value}
                                onChange={(e) =>
                                  replace(i, { [key]: e.target.value })
                                }
                                className={cn(
                                  "h-8 w-full rounded-lg border px-2.5 text-[13.5px] text-slate-900 transition-colors",
                                  "focus:bg-white focus:outline-none focus:ring-2 dark:text-slate-100 dark:focus:bg-slate-900",
                                  isCellErr
                                    ? "border-rose-300/95 bg-rose-50/60 focus:border-rose-500 focus:ring-rose-500/25 dark:border-rose-500/50 dark:bg-rose-500/12 dark:focus:border-rose-400"
                                    : isCellWarn
                                      ? "border-amber-300/90 bg-amber-50/50 focus:border-amber-500 focus:ring-amber-500/25 dark:border-amber-500/45 dark:bg-amber-500/10"
                                      : "border-transparent bg-transparent hover:border-slate-200/90 hover:bg-white/80 focus:border-indigo-500 focus:ring-indigo-500/20 dark:hover:border-slate-700 dark:hover:bg-slate-900/70 dark:focus:border-indigo-400",
                                  wide
                                    ? "min-w-[180px]"
                                    : shortNum
                                      ? "min-w-[78px]"
                                      : "min-w-[110px]",
                                  monoKeys.has(key) &&
                                    "font-mono text-[12.5px] tabular-nums",
                                )}
                              />
                            )}
                          </td>
                        );
                      })}
                      <td className="px-2 py-1.5 text-center">
                        <Button
                          variant="ghost"
                          size="iconSm"
                          aria-label={"Xóa dòng " + (i + 1)}
                          className="text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                          onClick={() => {
                            edit({ [tab]: rows.filter((_, j) => j !== i) });
                            update({ row: Math.max(0, i - 1) });
                          }}
                        >
                          <Trash2 />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </fieldset>

      {!filtered.length && (
        <div className="p-5">
          <EmptyState
            icon={
              <IconTile tone="indigo" size="lg">
                <Table2 />
              </IconTile>
            }
            title={
              filter || onlyIssues
                ? "Không có kết quả"
                : "Chưa có " + labels[tab].toLowerCase()
            }
            description={
              onlyIssues
                ? "Bảng này không còn dòng dữ liệu nào bị lỗi."
                : filter
                  ? "Không tìm thấy dòng phù hợp với từ khóa."
                  : "Bấm Thêm dòng hoặc phím Insert để bắt đầu nhập dữ liệu."
            }
            action={
              onlyIssues ? (
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => setOnlyIssues(false)}
                >
                  Hiện toàn bộ dòng
                </Button>
              ) : undefined
            }
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50/50 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/35 dark:text-slate-400">
        <span className="font-medium tabular-nums">
          {filtered.length} dòng
          {tabRowIssuesCount > 0
            ? ` · ${tabRowIssuesCount} dòng cần kiểm tra`
            : ""}
        </span>
        {last > 0 && (
          <div className="flex items-center gap-2 tabular-nums">
            <Button
              size="xs"
              variant="secondary"
              disabled={!start}
              onClick={() => setPage(start / 50 - 1)}
            >
              Trước
            </Button>
            <span className="font-medium">
              {start / 50 + 1}/{last + 1}
            </span>
            <Button
              size="xs"
              variant="secondary"
              disabled={start / 50 === last}
              onClick={() => setPage(start / 50 + 1)}
            >
              Sau
            </Button>
          </div>
        )}
        <Button
          size="sm"
          variant={tab === "rooms" ? "soft" : "secondary"}
          onClick={() =>
            navigate(
              tab === "courses" ? "slots" : tab === "slots" ? "rooms" : "audit",
            )
          }
        >
          {tab === "courses"
            ? "Kiểm tra ca thi"
            : tab === "slots"
              ? "Kiểm tra phòng thi"
              : "Kiểm tra dữ liệu"}
          <ArrowRight />
        </Button>
      </div>
    </Card>
  );
}
