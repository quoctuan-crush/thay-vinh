import { useMemo, useRef, useState } from "react";
import {
  Download,
  FileCheck2,
  X,
  ArrowRight,
  BookOpen,
  Clock3,
  DoorOpen,
  Network,
  UploadCloud,
  FileCode2,
  ShieldCheck,
  ShieldAlert,
  TriangleAlert,
  Wrench,
  Sparkles,
  FileSpreadsheet,
  Table2,
  Code2,
} from "lucide-react";
import { templates } from "../types/catalog";
import { useSources } from "../hooks/useSources";
import { navigate } from "../hooks/useExam";
import { update, useDesk } from "../entities/store";
import { download } from "../entities/format";
import {
  autoFixStagedFile,
  inspectStagedFiles,
  parseFilePreview,
  type FileIssue,
  type FileSlotIndex,
} from "../entities/diagnostics";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  IconTile,
  InsetPanel,
  Textarea,
  cn,
  type TileTone,
} from "../components/ui";

const names = [
  "Môn thi hoặc đăng ký",
  "Ca thi",
  "Phòng thi",
  "Đồ thị xung đột",
];
const formatHints = [
  "CSV môn thi hoặc đăng ký SV",
  "CSV ngày, giờ, giám thị, số phòng",
  "CSV tòa nhà, sức chứa, phòng máy",
  "COL / DIMACS · tùy chọn",
];
const formatIcons = [BookOpen, Clock3, DoorOpen, Network];
const tones: TileTone[] = ["indigo", "sky", "emerald", "amber"];

export function Templates() {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
      {templates.map(([title, header]) => {
        const cols = header.split(",").length;
        return (
          <button
            key={title}
            type="button"
            onClick={() =>
              download(
                new Blob(["\uFEFF" + header + "\r\n"], { type: "text/csv" }),
                title + ".csv",
              )
            }
            className="group flex items-center gap-3 rounded-xl border border-slate-200/85 bg-white p-3 text-left shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 cursor-pointer dark:border-slate-800 dark:bg-slate-900/75 dark:hover:border-indigo-500/45"
          >
            <IconTile tone="indigo" size="sm">
              <FileSpreadsheet />
            </IconTile>
            <span className="min-w-0 flex-1">
              <strong className="block truncate text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </strong>
              <small className="block truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {cols} cột chuẩn UTF-8
              </small>
            </span>
            <Download className="size-4 shrink-0 text-slate-400 transition-colors group-hover:text-indigo-600 dark:group-hover:text-indigo-400" />
          </button>
        );
      })}
    </div>
  );
}

export function Sources() {
  const { uploads, busy, fix, setFix, load, apply, change } = useSources();
  const draft = useDesk((s) => s.draft);
  const [dragging, setDragging] = useState(false);
  const [filter, setFilter] = useState<"all" | "error" | "warning">("all");
  const [editorMode, setEditorMode] = useState<"code" | "preview">("code");
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const hasFiles = uploads.some(Boolean);
  const report = useMemo(
    () => inspectStagedFiles(uploads, draft),
    [uploads, draft],
  );

  function jumpToIssue(
    slot: FileSlotIndex,
    line?: number,
    mode: "code" | "preview" = "code",
  ) {
    setFix(slot);
    setEditorMode(mode);
    setActiveLine(line ?? null);
    if (mode !== "code") return;
    requestAnimationFrame(() => {
      const area = editorRef.current;
      const text = uploads[slot]?.text;
      if (!area || !text || !line) {
        area?.focus();
        return;
      }
      const lines = text.split("\n");
      const targetIdx = Math.max(0, Math.min(line - 1, lines.length - 1));
      let start = 0;
      for (let k = 0; k < targetIdx; k++) start += lines[k].length + 1;
      const end = start + lines[targetIdx].length;
      area.focus();
      area.setSelectionRange(start, end);
      area.scrollTop = Math.max(0, targetIdx * 20 - 48);
    });
  }

  function smartFixFile(slot: number) {
    const file = uploads[slot];
    if (!file) return;
    const res = autoFixStagedFile(slot as FileSlotIndex, file.text);
    change(slot, res.text);
    update({
      message:
        res.fixedCount > 0
          ? `Đã tự động chuẩn hóa ${res.fixedCount} lỗi định dạng trong tệp ${file.name}.`
          : `Định dạng ngày giờ và dấu phân cách trong ${file.name} đã chuẩn.`,
    });
  }

  const visibleIssues = useMemo(() => {
    if (filter === "all") return report.issues;
    return report.issues.filter((i) => i.severity === filter);
  }, [report.issues, filter]);

  const currentFile = fix >= 0 ? uploads[fix] : null;
  const currentSummary = fix >= 0 ? report.summaries[fix] : null;

  const currentPreview = useMemo(
    () =>
      currentFile && fix >= 0
        ? parseFilePreview(fix as FileSlotIndex, currentFile.text, 60)
        : null,
    [currentFile, fix],
  );

  const currentLineIssues = useMemo(() => {
    const map = new Map<number, FileIssue[]>();
    if (!currentSummary) return map;
    for (const iss of currentSummary.issues) {
      if (iss.line === undefined) continue;
      const list = map.get(iss.line) ?? [];
      list.push(iss);
      map.set(iss.line, list);
    }
    return map;
  }, [currentSummary]);

  return (
    <Card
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
        "transition-all duration-150",
        dragging &&
          "ring-2 ring-indigo-500 border-indigo-400 bg-indigo-50/20 dark:bg-indigo-950/20",
      )}
    >
      <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-slate-800">
        <div className="space-y-1">
          <CardTitle>
            <UploadCloud />
            Chọn hoặc kéo thả tệp vào đây
          </CardTitle>
          <CardDescription>
            Chọn một hoặc nhiều tệp (tối đa 15 MB mỗi tệp). Hệ thống tự động
            nhận diện loại bảng và rà soát sai sót từng dòng trước khi nhập.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {hasFiles &&
            (report.errorCount > 0 ? (
              <Badge variant="rose" className="py-1">
                <ShieldAlert className="size-3.5" />
                {report.errorCount} lỗi cần sửa
              </Badge>
            ) : report.warningCount > 0 ? (
              <Badge variant="warning" className="py-1">
                <TriangleAlert className="size-3.5" />
                {report.warningCount} lưu ý
              </Badge>
            ) : (
              <Badge variant="success" className="py-1">
                <ShieldCheck className="size-3.5" />
                Dữ liệu tệp hợp lệ
              </Badge>
            ))}
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() => navigate("audit")}
          >
            <ShieldCheck />
            Trạm kiểm tra dữ liệu
          </Button>
          <Button
            variant="primary"
            disabled={busy || !hasFiles}
            onClick={apply}
          >
            Nhập vào bảng
            <ArrowRight />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {names.map((title, i) => {
            const Icon = formatIcons[i];
            const loaded = uploads[i];
            const summary = report.summaries[i];
            const hasErr = (summary?.errorCount ?? 0) > 0;
            const hasWarn = !hasErr && (summary?.warningCount ?? 0) > 0;
            const kb = loaded
              ? Math.max(0.1, loaded.text.length / 1024).toFixed(1)
              : null;

            return (
              <div
                key={title}
                className={cn(
                  "group relative flex flex-col justify-between rounded-2xl border p-4 transition-all duration-150",
                  !loaded
                    ? "border-dashed border-slate-300/90 bg-slate-50/50 hover:border-indigo-400 hover:bg-indigo-50/25 dark:border-slate-700/90 dark:bg-slate-900/40 dark:hover:border-indigo-400/60 dark:hover:bg-indigo-500/10"
                    : hasErr
                      ? "border-rose-300/95 bg-rose-50/35 shadow-2xs dark:border-rose-500/45 dark:bg-rose-500/10"
                      : hasWarn
                        ? "border-amber-300/95 bg-amber-50/35 shadow-2xs dark:border-amber-500/45 dark:bg-amber-500/10"
                        : "border-emerald-300/90 bg-emerald-50/35 shadow-2xs dark:border-emerald-500/40 dark:bg-emerald-500/10",
                )}
              >
                <label className="flex flex-1 cursor-pointer flex-col items-start gap-3">
                  <div className="flex w-full items-center justify-between gap-2">
                    <IconTile
                      tone={
                        !loaded
                          ? tones[i]
                          : hasErr
                            ? "rose"
                            : hasWarn
                              ? "amber"
                              : "emerald"
                      }
                    >
                      {loaded ? (
                        hasErr ? (
                          <ShieldAlert />
                        ) : hasWarn ? (
                          <TriangleAlert />
                        ) : (
                          <FileCheck2 />
                        )
                      ) : (
                        <Icon />
                      )}
                    </IconTile>
                    {loaded && summary && (
                      <Badge
                        variant={
                          hasErr ? "rose" : hasWarn ? "warning" : "success"
                        }
                      >
                        {hasErr
                          ? `${summary.errorCount} lỗi`
                          : hasWarn
                            ? `${summary.warningCount} lưu ý`
                            : `${summary.rowCount} ${i === 3 ? "cạnh" : "dòng"}`}
                      </Badge>
                    )}
                  </div>
                  <div className="min-w-0 w-full space-y-0.5">
                    <b className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {title}
                    </b>
                    <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                      {loaded ? `${loaded.name} · ${kb} KB` : formatHints[i]}
                    </span>
                  </div>
                  <input
                    aria-label={title}
                    type="file"
                    disabled={busy}
                    accept=".csv,.col,.dim,.dimacs,.edge,.txt"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      load(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>

                {loaded && (
                  <div
                    className={cn(
                      "mt-3.5 flex items-center gap-1.5 border-t pt-3",
                      hasErr
                        ? "border-rose-200/75 dark:border-rose-500/25"
                        : hasWarn
                          ? "border-amber-200/75 dark:border-amber-500/25"
                          : "border-emerald-200/70 dark:border-emerald-500/20",
                    )}
                  >
                    <Button
                      size="xs"
                      variant="secondary"
                      className="flex-1"
                      onClick={() =>
                        jumpToIssue(
                          i as FileSlotIndex,
                          summary?.issues[0]?.line,
                          "preview",
                        )
                      }
                    >
                      Xem bảng
                    </Button>
                    <Button
                      size="xs"
                      variant={hasErr ? "dangerSoft" : "secondary"}
                      className="flex-1"
                      onClick={() =>
                        jumpToIssue(
                          i as FileSlotIndex,
                          summary?.issues[0]?.line,
                          "code",
                        )
                      }
                    >
                      Xem và sửa
                    </Button>
                    <Button
                      size="iconSm"
                      variant="ghost"
                      aria-label={"Bỏ " + title}
                      disabled={busy}
                      onClick={() => change(i)}
                    >
                      <X />
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {hasFiles && (
          <section
            aria-label="Kết quả kiểm tra sai sót tệp"
            className={cn(
              "rounded-2xl border p-4 transition-colors",
              report.errorCount > 0
                ? "border-rose-200/90 bg-rose-50/40 dark:border-rose-500/30 dark:bg-rose-950/20"
                : report.warningCount > 0
                  ? "border-amber-200/90 bg-amber-50/40 dark:border-amber-500/30 dark:bg-amber-950/20"
                  : "border-emerald-200/90 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-950/20",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <IconTile
                  size="sm"
                  tone={
                    report.errorCount > 0
                      ? "rose"
                      : report.warningCount > 0
                        ? "amber"
                        : "emerald"
                  }
                >
                  {report.errorCount > 0 ? (
                    <ShieldAlert />
                  ) : report.warningCount > 0 ? (
                    <TriangleAlert />
                  ) : (
                    <ShieldCheck />
                  )}
                </IconTile>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {report.errorCount > 0
                      ? `Phát hiện ${report.errorCount} sai sót dữ liệu cần khắc phục trước khi nhập`
                      : report.warningCount > 0
                        ? `Tệp hợp lệ cú pháp · Có ${report.warningCount} lưu ý đối chiếu`
                        : "Kiểm định tệp hoàn tất · Không phát hiện sai sót"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {report.errorCount === 0 && report.warningCount === 0
                      ? "Tiêu đề cột, định dạng mã, ngày giờ và tham chiếu chéo giữa các tệp đều khớp."
                      : "Bấm vào từng mục lỗi bên dưới để mở ngay dòng cần sửa hoặc dùng nút Sửa nhanh định dạng."}
                  </p>
                </div>
              </div>

              {report.issues.length > 0 && (
                <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/85 bg-white/90 p-1 text-xs dark:border-slate-800 dark:bg-slate-900/90">
                  {(
                    [
                      ["all", `Tất cả (${report.issues.length})`],
                      ["error", `Lỗi (${report.errorCount})`],
                      ["warning", `Lưu ý (${report.warningCount})`],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFilter(key)}
                      className={cn(
                        "rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer",
                        filter === key
                          ? "bg-indigo-600 text-white dark:bg-indigo-500"
                          : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {visibleIssues.length > 0 && (
              <div className="mt-3.5 max-h-64 space-y-2 overflow-y-auto pr-1">
                {visibleIssues.map((issue: FileIssue, idx: number) => (
                  <div
                    key={`${issue.slot}-${issue.line ?? 0}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/85 bg-white/95 px-3.5 py-2.5 text-xs shadow-2xs dark:border-slate-800 dark:bg-[#111726]/95"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={
                            issue.severity === "error" ? "rose" : "warning"
                          }
                        >
                          {issue.severity === "error" ? "Lỗi" : "Lưu ý"}
                        </Badge>
                        <Badge variant="neutral">{names[issue.slot]}</Badge>
                        {issue.line !== undefined && (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Dòng {issue.line}
                          </span>
                        )}
                        {issue.column && (
                          <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                            Cột {issue.column}
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] font-medium text-slate-800 dark:text-slate-200">
                        {issue.message}
                      </p>
                      {issue.hint && (
                        <p className="font-mono text-[11.5px] text-indigo-600 dark:text-indigo-400">
                          {issue.hint}
                        </p>
                      )}
                    </div>

                    <Button
                      size="xs"
                      variant={
                        issue.severity === "error" ? "dangerSoft" : "secondary"
                      }
                      onClick={() =>
                        jumpToIssue(issue.slot, issue.line, "code")
                      }
                    >
                      <Wrench />
                      {issue.line ? `Sửa dòng ${issue.line}` : "Mở trình sửa"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {currentFile && (
          <InsetPanel className="space-y-3 border-indigo-200/80 dark:border-indigo-500/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <FileCode2 className="size-4 text-indigo-500" />
                  Kiểm tra & sửa ·{" "}
                  <span className="font-mono text-xs text-indigo-600 dark:text-indigo-300">
                    {currentFile.name}
                  </span>
                </h3>
                {currentSummary && (
                  <Badge
                    variant={
                      currentSummary.errorCount > 0
                        ? "rose"
                        : currentSummary.warningCount > 0
                          ? "warning"
                          : "success"
                    }
                  >
                    {currentSummary.errorCount > 0
                      ? `${currentSummary.errorCount} lỗi trong tệp`
                      : currentSummary.warningCount > 0
                        ? `${currentSummary.warningCount} lưu ý`
                        : "Đã hợp lệ"}
                  </Badge>
                )}
                {activeLine && editorMode === "code" && (
                  <Badge variant="indigo">Đang trỏ dòng {activeLine}</Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/85 bg-white p-0.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setEditorMode("preview")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium cursor-pointer",
                      editorMode === "preview"
                        ? "bg-indigo-600 text-white dark:bg-indigo-500"
                        : "text-slate-600 dark:text-slate-400",
                    )}
                  >
                    <Table2 className="size-3.5" />
                    Bảng xem trước
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode("code")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium cursor-pointer",
                      editorMode === "code"
                        ? "bg-indigo-600 text-white dark:bg-indigo-500"
                        : "text-slate-600 dark:text-slate-400",
                    )}
                  >
                    <Code2 className="size-3.5" />
                    Mã nguồn
                  </button>
                </div>

                <Button
                  size="xs"
                  variant="soft"
                  disabled={busy}
                  onClick={() => smartFixFile(fix)}
                  title="Tự động chuẩn hóa ngày dd/mm/yyyy, giờ HH:MM, phòng máy 0/1, dấu phân cách | và cạnh trùng"
                >
                  <Sparkles />
                  Sửa nhanh định dạng
                </Button>
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => {
                    setFix(-1);
                    setActiveLine(null);
                  }}
                >
                  Đóng trình sửa
                </Button>
              </div>
            </div>

            {currentSummary && currentSummary.issues.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Nhảy nhanh tới lỗi:
                </span>
                {currentSummary.issues.slice(0, 10).map((iss, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      jumpToIssue(fix as FileSlotIndex, iss.line ?? 1, "code")
                    }
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[11px] font-semibold transition-colors cursor-pointer",
                      iss.severity === "error"
                        ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                        : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
                    )}
                  >
                    Dòng {iss.line ?? 1}
                    {iss.column ? ` · ${iss.column}` : ""}
                  </button>
                ))}
              </div>
            )}

            {editorMode === "preview" && currentPreview ? (
              <div className="max-h-80 overflow-auto rounded-xl border border-slate-200/85 bg-white dark:border-slate-800 dark:bg-[#111726]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50/95 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-900/95 dark:text-slate-400">
                    <tr className="border-b border-slate-200/80 dark:border-slate-800">
                      <th className="w-12 px-2.5 py-2 text-center">Dòng</th>
                      {currentPreview.headers.map((h, idx) => (
                        <th
                          key={`${h}-${idx}`}
                          className="px-2.5 py-2 font-mono whitespace-nowrap"
                        >
                          {h || `Cột ${idx + 1}`}
                        </th>
                      ))}
                      <th className="px-2.5 py-2">Kiểm định</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/75">
                    {currentPreview.rows.map((r) => {
                      const rowIssues = currentLineIssues.get(r.line) ?? [];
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
                              ? "bg-rose-50/60 dark:bg-rose-500/12"
                              : hasWarn
                                ? "bg-amber-50/55 dark:bg-amber-500/10"
                                : "hover:bg-slate-50/75 dark:hover:bg-slate-800/40",
                          )}
                        >
                          <td className="px-2.5 py-2 text-center font-mono font-semibold tabular-nums text-slate-400">
                            {r.line}
                          </td>
                          {currentPreview.headers.map((_, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-2.5 py-2 font-mono text-slate-800 dark:text-slate-200"
                            >
                              {r.cells[cIdx] ?? (
                                <span className="text-rose-500 italic">
                                  (thiếu)
                                </span>
                              )}
                            </td>
                          ))}
                          <td className="px-2.5 py-2">
                            {rowIssues.length > 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  jumpToIssue(
                                    fix as FileSlotIndex,
                                    r.line,
                                    "code",
                                  )
                                }
                                className={cn(
                                  "text-left font-medium underline-offset-2 hover:underline cursor-pointer",
                                  hasErr
                                    ? "text-rose-600 dark:text-rose-300"
                                    : "text-amber-700 dark:text-amber-300",
                                )}
                              >
                                {rowIssues.map((i) => i.message).join(" · ")}
                              </button>
                            ) : (
                              <Badge variant="success">Đạt</Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-[44px_1fr] overflow-hidden rounded-xl border border-slate-200/85 bg-white dark:border-slate-800 dark:bg-slate-900/90">
                <div
                  aria-hidden="true"
                  className="select-none border-r border-slate-200/80 bg-slate-50/90 py-2.5 text-right font-mono text-xs leading-5 text-slate-400 dark:border-slate-800 dark:bg-slate-950/50"
                >
                  {currentFile.text.split("\n").map((_, idx) => {
                    const ln = idx + 1;
                    const hasIss = currentLineIssues.has(ln);
                    return (
                      <div
                        key={ln}
                        className={cn(
                          "px-2",
                          hasIss &&
                            "bg-rose-100 font-bold text-rose-700 dark:bg-rose-500/25 dark:text-rose-300",
                        )}
                      >
                        {ln}
                      </div>
                    );
                  })}
                </div>
                <Textarea
                  ref={editorRef}
                  aria-label="Nội dung tệp"
                  rows={Math.min(
                    15,
                    Math.max(8, currentFile.text.split("\n").length + 1),
                  )}
                  value={currentFile.text}
                  disabled={busy}
                  spellCheck={false}
                  className="rounded-none border-0 bg-transparent font-mono text-xs leading-5 shadow-none focus:ring-0"
                  onChange={(e) => change(fix, e.target.value)}
                />
              </div>
            )}
          </InsetPanel>
        )}

        <div className="space-y-3 border-t border-slate-200/80 pt-5 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tải tệp mẫu chuẩn
            </h3>
            <span className="text-xs text-slate-400 dark:text-slate-500">
              Mã hóa UTF-8 BOM · Mở trực tiếp bằng Excel
            </span>
          </div>
          <Templates />
        </div>
      </CardContent>
    </Card>
  );
}
