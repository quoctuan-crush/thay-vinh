import { selectDraftReport, selectFileReport } from "./selectors";
import { useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  FileSpreadsheet,
  BookOpen,
  Clock3,
  DoorOpen,
  MonitorCheck,
  Network,
} from "lucide-react";
import { edit, update, useDesk } from "../../store/exam.store";
import { download } from "../../utils/format";
import {
  autoFixDraft,
  autoFixStagedFile,
  exportDiagnosticsCsv,
  parseFilePreview,
  type DraftIssue,
  type FileIssue,
  type FileSlotIndex,
} from "./diagnostics";
import { type EditorView } from "../../app/navigation";
import { navigate } from "../../app/navigate";
import { useImport } from "../import/useImport";

export function useValidation() {
  const { draft, busy } = useDesk(
    useShallow((s) => ({ draft: s.draft, busy: s.busy })),
  );
  const { uploads, load, apply, change } = useImport();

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
    () => (stagedCount > 0 ? selectFileReport(uploads, draft) : null),
    [stagedCount, uploads, draft],
  );
  const draftHealth = useMemo(() => selectDraftReport(draft), [draft]);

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

  return {
    stagedCount,
    fileReport,
    draftHealth,
    section,
    setSection,
    tableFilter,
    setTableFilter,
    healthOverview: {
      totalErrors,
      readinessScore,
      totalWarnings,
      busy,
      handleAutoFixAll,
      handleExportReport,
      stagedCount,
      fileReport,
      apply,
      draftHealth,
      pillars,
    },
    draftIssues: { filteredDraftIssues, draftHealth, jumpToDraftIssue },
    fileIssues: {
      setDragging,
      load,
      dragging,
      stagedCount,
      busy,
      uploads,
      fileReport,
      activeSlot,
      setSelectedSlot,
      activeUpload,
      setFileMode,
      fileMode,
      change,
      activeSummary,
      preview,
      lineIssueMap,
    },
  };
}
