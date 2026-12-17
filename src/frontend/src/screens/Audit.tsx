import { useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  ShieldCheck,
  ShieldAlert,
  TriangleAlert,
  Sparkles,
  Download,
  ArrowRight,
  UploadCloud,
  FileSpreadsheet,
  Table2,
  Code2,
  LocateFixed,
  BookOpen,
  Clock3,
  DoorOpen,
  MonitorCheck,
  Network,
  Check,
  X,
} from "lucide-react";
import { edit, update, useDesk } from "../entities/store";
import { download } from "../entities/format";
import {
  autoFixDraft,
  autoFixStagedFile,
  exportDiagnosticsCsv,
  inspectDraft,
  inspectStagedFiles,
  parseFilePreview,
  type DraftIssue,
  type FileIssue,
  type FileSlotIndex,
} from "../entities/diagnostics";
import { labels, type EditorView } from "../types/catalog";
import { navigate, review } from "../hooks/useExam";
import { useSources } from "../hooks/useSources";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  IconTile,
  Textarea,
  cn,
} from "../components/ui";

const slotNames = [
  "Môn thi / Đăng ký",
  "Ca thi",
  "Phòng thi",
  "Đồ thị xung đột",
];

export function Audit() {
  const { draft, busy } = useDesk(
    useShallow((s) => ({ draft: s.draft, busy: s.busy })),
  );
  const { uploads, load, apply, change } = useSources();

  const stagedCount = uploads.filter(Boolean).length;
  const firstStagedSlot = uploads.findIndex(Boolean);

  const [section, setSection] = useState<"tables" | "files">(
    stagedCount > 0 ? "files" : "tables",
  );
  const [selectedSlot, setSelectedSlot] = useState<FileSlotIndex>(
    (firstStagedSlot >= 0 ? firstStagedSlot : 0) as FileSlotIndex,
  );
  const [fileMode, setFileMode] = useState<"preview" | "code">("preview");
  const [tableFilter, setTableFilter] = useState<"all" | EditorView>("all");
  const [dragging, setDragging] = useState(false);

  const fileReport = useMemo(
    () => (stagedCount > 0 ? inspectStagedFiles(uploads, draft) : null),
    [stagedCount, uploads, draft],
  );
  const draftHealth = useMemo(() => inspectDraft(draft), [draft]);

  const activeSlot: FileSlotIndex = uploads[selectedSlot]
    ? selectedSlot
    : ((firstStagedSlot >= 0 ? firstStagedSlot : 0) as FileSlotIndex);
  const activeUpload = uploads[activeSlot];
  const activeSummary = fileReport?.summaries[activeSlot] ?? null;

  const preview = useMemo(
    () =>
      activeUpload ? parseFilePreview(activeSlot, activeUpload.text, 80) : null,
    [activeSlot, activeUpload],
  );

  const lineIssueMap = useMemo(() => {
    const map = new Map<number, FileIssue[]>();
    if (!activeSummary) return map;
    for (const iss of activeSummary.issues) {
      if (iss.line === undefined) continue;
      const list = map.get(iss.line) ?? [];
      list.push(iss);
      map.set(iss.line, list);
    }
    return map;
  }, [activeSummary]);

  const totalErrors = draftHealth.errorCount + (fileReport?.errorCount ?? 0);
  const totalWarnings =
    draftHealth.warningCount + (fileReport?.warningCount ?? 0);

  const readinessScore = Math.max(
    12,
    Math.min(100, 100 - totalErrors * 14 - totalWarnings * 4),
  );

  function handleAutoFixAll() {
    let fixedTotal = 0;
    uploads.forEach((u, idx) => {
      if (!u) return;
      const res = autoFixStagedFile(idx as FileSlotIndex, u.text);
      if (res.fixedCount > 0) {
        change(idx, res.text);
        fixedTotal += res.fixedCount;
      }
    });
    const draftRes = autoFixDraft(draft);
    if (draftRes.fixedCount > 0) {
      edit(draftRes.draft);
      fixedTotal += draftRes.fixedCount;
    }
    update({
      message:
        fixedTotal > 0
          ? `Đã tự động chuẩn hóa ${fixedTotal} mục định dạng ngày giờ, mã phân cách và sĩ số.`
          : "Các định dạng ngày giờ, khoảng trắng và danh sách mã đã ở trạng thái chuẩn.",
    });
  }

  function handleExportReport() {
    const csv = exportDiagnosticsCsv(fileReport, draftHealth);
    download(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
      "Bien-ban-kiem-tra-du-lieu.csv",
    );
  }

  function jumpToDraftIssue(iss: DraftIssue) {
    update({ row: iss.row ?? 0 });
    navigate(iss.view);
  }

  const pillars = [
    {
      title: "Tệp nguồn (CSV / DIMACS)",
      Icon: FileSpreadsheet,
      ok: !fileReport || fileReport.errorCount === 0,
      warn: (fileReport?.warningCount ?? 0) > 0,
      stat:
        stagedCount === 0
          ? "Chưa chọn tệp chờ"
          : fileReport && fileReport.errorCount > 0
            ? `${fileReport.errorCount} lỗi trong ${stagedCount} tệp`
            : `${stagedCount} tệp hợp lệ`,
      desc: "Kiểm tra tiêu đề cột, ngoặc kép, dấu phân cách | và đỉnh đồ thị.",
      action: () => setSection("files"),
    },
    {
      title: "Bảng Ca thi (2–6 ca/ngày)",
      Icon: Clock3,
      ok: draftHealth.byView.slots.errors === 0,
      warn: draftHealth.byView.slots.warnings > 0,
      stat:
        draftHealth.byView.slots.errors > 0
          ? `${draftHealth.byView.slots.errors} lỗi ca thi`
          : `${draft.slots.length} ca hợp lệ`,
      desc: "Định dạng dd/mm/yyyy, HH:MM, không trùng giờ và đủ 2–6 ca/ngày.",
      action: () => navigate("slots"),
    },
    {
      title: "Phòng thi & Giám thị",
      Icon: DoorOpen,
      ok: draftHealth.byView.rooms.errors === 0,
      warn: draftHealth.byView.rooms.warnings > 0,
      stat:
        draftHealth.byView.rooms.errors > 0
          ? `${draftHealth.byView.rooms.errors} lỗi phòng`
          : `${draft.rooms.length} phòng · Tối đa ${draftHealth.stats.maxSlotSeats} ghế/ca`,
      desc: `Đối chiếu ca mở phòng và tỷ lệ ${draft.invigilatorsPerRoom} giám thị/phòng.`,
      action: () => navigate("rooms"),
    },
    {
      title: "Môn thi & Đồng bộ Sĩ số",
      Icon: BookOpen,
      ok: draftHealth.byView.courses.errors === 0,
      warn: draftHealth.byView.courses.warnings > 0,
      stat:
        draftHealth.byView.courses.errors > 0
          ? `${draftHealth.byView.courses.errors} lỗi môn thi`
          : `${draft.courses.length} môn · ${draftHealth.stats.totalSeats.toLocaleString("vi-VN")} lượt`,
      desc: "Mã môn, thời lượng 1–600 phút và khớp sĩ số với danh sách SV (F4).",
      action: () => navigate("courses"),
    },
    {
      title: "Phòng máy thực hành",
      Icon: MonitorCheck,
      ok:
        draftHealth.stats.labCourses === 0 ||
        (draftHealth.stats.labRooms > 0 &&
          !draftHealth.issues.some((i) => i.field === "requireLab")),
      warn: false,
      stat:
        draftHealth.stats.labCourses === 0
          ? "Không yêu cầu phòng máy"
          : `${draftHealth.stats.labCourses} môn · ${draftHealth.stats.labRooms} phòng máy`,
      desc:
        draftHealth.stats.labCourses > 0
          ? `Tối đa ${draftHealth.stats.maxLabSlotSeats} ghế phòng máy mỗi ca.`
          : "Tất cả môn hiện tại đều có thể thi phòng tiêu chuẩn.",
      action: () => navigate("rooms"),
    },
    {
      title: "Đồ thị xung đột & Nhóm môn",
      Icon: Network,
      ok: !draftHealth.issues.some(
        (i) =>
          i.severity === "error" &&
          (i.field === "conflictIds" || i.field === "allowedSlotIds"),
      ),
      warn: false,
      stat: `${draftHealth.stats.conflictEdges} cạnh xung đột`,
      desc: "Gộp từ sinh viên chung, giảng viên chung và kiểm tra nhóm Clique.",
      action: () => {
        setSection("tables");
        setTableFilter("courses");
      },
    },
  ];

  const filteredDraftIssues =
    tableFilter === "all"
      ? draftHealth.issues
      : draftHealth.issues.filter((i) => i.view === tableFilter);

  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -top-20 -right-20 size-64 rounded-full bg-indigo-500/8 blur-3xl dark:bg-indigo-500/15" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "grid size-14 shrink-0 place-items-center rounded-2xl font-mono text-base font-bold tabular-nums ring-1 ring-inset",
                totalErrors === 0
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30"
                  : "bg-rose-50 text-rose-700 ring-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30",
              )}
            >
              {readinessScore}%
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold tracking-[-0.02em] text-slate-900 dark:text-white">
                  {totalErrors === 0
                    ? "Dữ liệu đạt chuẩn · Sẵn sàng xếp lịch tự động"
                    : `Phát hiện ${totalErrors} sai sót dữ liệu cần xử lý`}
                </h2>
                <Badge
                  variant={
                    totalErrors > 0
                      ? "rose"
                      : totalWarnings > 0
                        ? "warning"
                        : "success"
                  }
                >
                  {totalErrors > 0
                    ? `${totalErrors} lỗi chặn`
                    : totalWarnings > 0
                      ? `${totalWarnings} lưu ý`
                      : "0 lỗi"}
                </Badge>
              </div>
              <p className="max-w-2xl text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                Trạm kiểm định tự động đối chiếu cú pháp tệp CSV/DIMACS, sự
                thống nhất mã ca – mã môn, định mức giám thị, sức chứa phòng máy
                và các nhóm môn xung đột trước khi gọi bộ giải xếp lịch.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="soft"
              size="sm"
              disabled={busy}
              onClick={handleAutoFixAll}
              title="Chuẩn hóa ngày dd/mm/yyyy, giờ HH:MM, dấu |, cắt khoảng trắng thừa và đồng bộ sĩ số theo mã sinh viên"
            >
              <Sparkles />
              Sửa nhanh định dạng
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={handleExportReport}
            >
              <Download />
              Xuất biên bản (.csv)
            </Button>
            {stagedCount > 0 && (fileReport?.errorCount ?? 0) === 0 ? (
              <Button
                variant="primary"
                size="sm"
                disabled={busy}
                onClick={apply}
              >
                Nhập {stagedCount} tệp vào bảng
                <ArrowRight />
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                disabled={busy || draftHealth.errorCount > 0}
                onClick={review}
              >
                Tiếp tục xếp lịch
                <ArrowRight />
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {pillars.map(({ title, Icon, ok, warn, stat, desc, action }) => (
          <button
            key={title}
            type="button"
            onClick={action}
            className={cn(
              "group flex flex-col justify-between gap-3 rounded-2xl border bg-white p-4 text-left shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md cursor-pointer dark:bg-[#111726]",
              !ok
                ? "border-rose-200/95 hover:border-rose-300 dark:border-rose-500/35"
                : warn
                  ? "border-amber-200/95 hover:border-amber-300 dark:border-amber-500/35"
                  : "border-slate-200/85 hover:border-indigo-300 dark:border-slate-800/85 dark:hover:border-indigo-500/45",
            )}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <IconTile
                  size="sm"
                  tone={!ok ? "rose" : warn ? "amber" : "emerald"}
                >
                  <Icon />
                </IconTile>
                <strong className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {title}
                </strong>
              </div>
              {!ok ? (
                <ShieldAlert className="size-4 shrink-0 text-rose-500" />
              ) : warn ? (
                <TriangleAlert className="size-4 shrink-0 text-amber-500" />
              ) : (
                <Check className="size-4 shrink-0 text-emerald-500" />
              )}
            </div>
            <div className="space-y-1">
              <span
                className={cn(
                  "block font-mono text-xs font-semibold tabular-nums",
                  !ok
                    ? "text-rose-600 dark:text-rose-400"
                    : warn
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-emerald-700 dark:text-emerald-300",
                )}
              >
                {stat}
              </span>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {desc}
              </p>
            </div>
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <div
            role="tablist"
            aria-label="Khu vực kiểm tra dữ liệu"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/85 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900/85"
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === "tables"}
              onClick={() => setSection("tables")}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all cursor-pointer",
                section === "tables"
                  ? "bg-white text-indigo-700 shadow-2xs dark:bg-slate-800 dark:text-indigo-300"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400",
              )}
            >
              <ShieldCheck className="size-3.5" />
              Kiểm định 3 bảng dữ liệu
              <Badge
                variant={
                  draftHealth.errorCount > 0
                    ? "rose"
                    : draftHealth.warningCount > 0
                      ? "warning"
                      : "success"
                }
              >
                {draftHealth.issues.length}
              </Badge>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === "files"}
              onClick={() => setSection("files")}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all cursor-pointer",
                section === "files"
                  ? "bg-white text-indigo-700 shadow-2xs dark:bg-slate-800 dark:text-indigo-300"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400",
              )}
            >
              <FileSpreadsheet className="size-3.5" />
              Rà soát & Xem trước tệp ({stagedCount})
              {fileReport && fileReport.errorCount > 0 && (
                <Badge variant="rose">{fileReport.errorCount} lỗi</Badge>
              )}
            </button>
          </div>

          {section === "tables" && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", `Tất cả (${draftHealth.issues.length})`],
                  [
                    "courses",
                    `Môn thi (${draftHealth.byView.courses.errors + draftHealth.byView.courses.warnings})`,
                  ],
                  [
                    "slots",
                    `Ca thi (${draftHealth.byView.slots.errors + draftHealth.byView.slots.warnings})`,
                  ],
                  [
                    "rooms",
                    `Phòng thi (${draftHealth.byView.rooms.errors + draftHealth.byView.rooms.warnings})`,
                  ],
                ] as const
              ).map(([key, label]) => (
                <Button
                  key={key}
                  size="xs"
                  variant={tableFilter === key ? "soft" : "secondary"}
                  onClick={() => setTableFilter(key)}
                >
                  {label}
                </Button>
              ))}
            </div>
          )}
        </CardHeader>

        {section === "tables" ? (
          <CardContent className="pt-5">
            {filteredDraftIssues.length === 0 ? (
              <EmptyState
                icon={
                  <IconTile tone="emerald" size="lg">
                    <ShieldCheck />
                  </IconTile>
                }
                title="Không có sai sót nào trong khu vực này"
                description="Tất cả mã định danh, ngày giờ, sĩ số, phòng máy và ràng buộc xung đột đều hợp lệ."
                action={
                  draftHealth.errorCount === 0 ? (
                    <Button variant="primary" size="sm" onClick={review}>
                      Tiếp tục xếp lịch
                      <ArrowRight />
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="space-y-2.5">
                {filteredDraftIssues.map((iss) => (
                  <div
                    key={iss.id}
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition-colors",
                      iss.severity === "error"
                        ? "border-rose-200/85 bg-rose-50/35 dark:border-rose-500/30 dark:bg-rose-500/8"
                        : "border-amber-200/85 bg-amber-50/35 dark:border-amber-500/30 dark:bg-amber-500/8",
                    )}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            iss.severity === "error" ? "rose" : "warning"
                          }
                        >
                          {iss.severity === "error" ? "Lỗi chặn" : "Lưu ý"}
                        </Badge>
                        <Badge variant="neutral">{labels[iss.view]}</Badge>
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          {iss.title}
                        </strong>
                      </div>
                      <p className="text-[13px] text-slate-600 dark:text-slate-300">
                        {iss.message}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={
                        iss.severity === "error" ? "dangerSoft" : "secondary"
                      }
                      onClick={() => jumpToDraftIssue(iss)}
                    >
                      <LocateFixed />
                      {iss.row !== undefined
                        ? `Mở ${labels[iss.view]} · Dòng ${iss.row + 1}`
                        : `Mở ${labels[iss.view]}`}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        ) : (
          <CardContent
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              load(e.dataTransfer.files);
            }}
            className={cn(
              "space-y-5 pt-5 transition-colors",
              dragging && "bg-indigo-50/30 dark:bg-indigo-950/20",
            )}
          >
            {stagedCount === 0 ? (
              <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-300/90 bg-slate-50/60 px-6 py-12 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/25 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-indigo-400/60">
                <IconTile tone="indigo" size="lg">
                  <UploadCloud />
                </IconTile>
                <div className="space-y-1">
                  <CardTitle className="justify-center">
                    Kéo thả hoặc chọn tệp CSV / DIMACS để kiểm tra thử
                  </CardTitle>
                  <CardDescription>
                    Hệ thống sẽ phân tích cấu trúc bảng, đánh dấu các dòng/cột
                    bị sai sót và cho phép sửa trực tiếp trước khi nạp vào kỳ
                    thi.
                  </CardDescription>
                </div>
                <span className="mt-1 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs">
                  Chọn tệp để kiểm định
                </span>
                <input
                  type="file"
                  aria-label="Chọn tệp để kiểm định"
                  accept=".csv,.col,.dim,.dimacs,.edge,.txt"
                  multiple
                  disabled={busy}
                  className="sr-only"
                  onChange={(e) => {
                    load(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {uploads.map((u, idx) => {
                      if (!u) return null;
                      const s = idx as FileSlotIndex;
                      const sum = fileReport?.summaries[s];
                      const active = s === activeSlot;
                      return (
                        <button
                          key={slotNames[s]}
                          type="button"
                          onClick={() => setSelectedSlot(s)}
                          className={cn(
                            "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer",
                            active
                              ? "border-indigo-500 bg-indigo-50/80 text-indigo-700 shadow-2xs dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-200"
                              : "border-slate-200/85 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
                          )}
                        >
                          <span>{u.name}</span>
                          {sum && (
                            <Badge
                              variant={
                                sum.errorCount > 0
                                  ? "rose"
                                  : sum.warningCount > 0
                                    ? "warning"
                                    : "success"
                              }
                            >
                              {sum.errorCount > 0
                                ? `${sum.errorCount} lỗi`
                                : sum.warningCount > 0
                                  ? `${sum.warningCount} lưu ý`
                                  : "Hợp lệ"}
                            </Badge>
                          )}
                        </button>
                      );
                    })}
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-400">
                      <UploadCloud className="size-3.5" />
                      Thêm tệp khác
                      <input
                        type="file"
                        accept=".csv,.col,.dim,.dimacs,.edge,.txt"
                        multiple
                        disabled={busy}
                        className="sr-only"
                        onChange={(e) => {
                          load(e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>

                  {activeUpload && (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/85 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900">
                        <button
                          type="button"
                          onClick={() => setFileMode("preview")}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer",
                            fileMode === "preview"
                              ? "bg-white text-indigo-700 shadow-2xs dark:bg-slate-800 dark:text-indigo-300"
                              : "text-slate-600 dark:text-slate-400",
                          )}
                        >
                          <Table2 className="size-3.5" />
                          Bảng xem trước
                        </button>
                        <button
                          type="button"
                          onClick={() => setFileMode("code")}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer",
                            fileMode === "code"
                              ? "bg-white text-indigo-700 shadow-2xs dark:bg-slate-800 dark:text-indigo-300"
                              : "text-slate-600 dark:text-slate-400",
                          )}
                        >
                          <Code2 className="size-3.5" />
                          Mã nguồn đánh số dòng
                        </button>
                      </div>

                      <Button
                        size="xs"
                        variant="ghost"
                        aria-label={"Bỏ tệp " + activeUpload.name}
                        onClick={() => change(activeSlot)}
                      >
                        <X />
                        Bỏ tệp
                      </Button>
                    </div>
                  )}
                </div>

                {activeSummary && activeSummary.issues.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-rose-200/80 bg-rose-50/40 p-3.5 dark:border-rose-500/30 dark:bg-rose-950/20">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs font-semibold text-rose-800 dark:text-rose-200">
                        Chi tiết sai sót trong tệp {activeUpload?.name} (
                        {activeSummary.issues.length})
                      </strong>
                      <Button
                        size="xs"
                        variant="soft"
                        onClick={() => {
                          if (!activeUpload) return;
                          const res = autoFixStagedFile(
                            activeSlot,
                            activeUpload.text,
                          );
                          change(activeSlot, res.text);
                        }}
                      >
                        <Sparkles />
                        Sửa tự động tệp này
                      </Button>
                    </div>
                    <div className="max-h-44 space-y-1.5 overflow-y-auto">
                      {activeSummary.issues.map((iss, idx) => (
                        <div
                          key={idx}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/85 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#111726]"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              variant={
                                iss.severity === "error" ? "rose" : "warning"
                              }
                            >
                              {iss.line ? `Dòng ${iss.line}` : "Tiêu đề"}
                            </Badge>
                            {iss.column && (
                              <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                                [{iss.column}]
                              </span>
                            )}
                            <span className="text-slate-700 dark:text-slate-200">
                              {iss.message}
                            </span>
                          </div>
                          <Button
                            size="xs"
                            variant="secondary"
                            onClick={() => setFileMode("code")}
                          >
                            Sửa mã
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeUpload && fileMode === "preview" && preview ? (
                  <div className="overflow-x-auto rounded-xl border border-slate-200/85 dark:border-slate-800">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200/80 bg-slate-50/95 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
                          <th className="w-14 px-3 py-2.5 text-center">Dòng</th>
                          {preview.headers.map((h, idx) => (
                            <th
                              key={`${h}-${idx}`}
                              className="px-3 py-2.5 font-mono whitespace-nowrap"
                            >
                              {h || `(Cột ${idx + 1})`}
                            </th>
                          ))}
                          <th className="px-3 py-2.5">Trạng thái dòng</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/75">
                        {preview.rows.map((r) => {
                          const rowIssues = lineIssueMap.get(r.line) ?? [];
                          const hasErr = rowIssues.some(
                            (i) => i.severity === "error",
                          );
                          const hasWarn =
                            !hasErr &&
                            rowIssues.some((i) => i.severity === "warning");
                          return (
                            <tr
                              key={r.line}
                              className={cn(
                                hasErr
                                  ? "bg-rose-50/55 dark:bg-rose-500/10"
                                  : hasWarn
                                    ? "bg-amber-50/50 dark:bg-amber-500/10"
                                    : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40",
                              )}
                            >
                              <td className="px-3 py-2 text-center font-mono font-semibold tabular-nums text-slate-400">
                                {r.line}
                              </td>
                              {preview.headers.map((_, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="px-3 py-2 font-mono text-slate-800 dark:text-slate-200"
                                >
                                  {r.cells[cIdx] ?? (
                                    <span className="text-rose-500 italic">
                                      (thiếu cột)
                                    </span>
                                  )}
                                </td>
                              ))}
                              <td className="px-3 py-2">
                                {rowIssues.length > 0 ? (
                                  <span
                                    className={cn(
                                      "font-medium",
                                      hasErr
                                        ? "text-rose-600 dark:text-rose-300"
                                        : "text-amber-700 dark:text-amber-300",
                                    )}
                                  >
                                    {rowIssues
                                      .map((i) => i.message)
                                      .join(" · ")}
                                  </span>
                                ) : (
                                  <Badge variant="success">Hợp lệ</Badge>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {preview.totalRows > preview.rows.length && (
                      <div className="border-t border-slate-200/80 bg-slate-50/70 px-4 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/50">
                        Đang hiển thị {preview.rows.length}/{preview.totalRows}{" "}
                        dòng đầu tiên. Toàn bộ {preview.totalRows} dòng đều đã
                        được quét lỗi.
                      </div>
                    )}
                  </div>
                ) : activeUpload ? (
                  <div className="grid grid-cols-[48px_1fr] overflow-hidden rounded-xl border border-slate-200/85 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/70">
                    <div
                      aria-hidden="true"
                      className="select-none border-r border-slate-200/80 py-2.5 text-right font-mono text-xs leading-5 text-slate-400 dark:border-slate-800"
                    >
                      {activeUpload.text.split("\n").map((_, idx) => {
                        const ln = idx + 1;
                        const hasIssue = lineIssueMap.has(ln);
                        return (
                          <div
                            key={ln}
                            className={cn(
                              "px-2",
                              hasIssue &&
                                "bg-rose-100 font-bold text-rose-700 dark:bg-rose-500/25 dark:text-rose-300",
                            )}
                          >
                            {ln}
                          </div>
                        );
                      })}
                    </div>
                    <Textarea
                      aria-label="Mã nguồn tệp kiểm định"
                      rows={Math.min(
                        18,
                        Math.max(8, activeUpload.text.split("\n").length + 1),
                      )}
                      spellCheck={false}
                      value={activeUpload.text}
                      disabled={busy}
                      onChange={(e) => change(activeSlot, e.target.value)}
                      className="rounded-none border-0 bg-transparent font-mono text-xs leading-5 shadow-none focus:ring-0"
                    />
                  </div>
                ) : null}
              </>
            )}
          </CardContent>
        )}
      </Card>
    </div>
  );
}
