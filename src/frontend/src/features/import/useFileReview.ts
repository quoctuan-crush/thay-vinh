import { selectFileReport } from "../validation/selectors";
import { useMemo, useRef, useState } from "react";
import { useImport } from "./useImport";
import { update, useDesk } from "../../store/exam.store";
import {
  autoFixStagedFile,
  parseFilePreview,
  type FileIssue,
  type FileSlotIndex,
} from "../validation/diagnostics";

export function useFileReview() {
  const { uploads, busy, fix, setFix, load, apply, change } = useImport();
  const draft = useDesk((s) => s.draft);
  const [dragging, setDragging] = useState(false);
  const [filter, setFilter] = useState<"all" | "error" | "warning">("all");
  const [editorMode, setEditorMode] = useState<"code" | "preview">("code");
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const hasFiles = uploads.some(Boolean);
  const report = useMemo(
    () => selectFileReport(uploads, draft),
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

  return {
    setDragging,
    load,
    dragging,
    hasFiles,
    report,
    busy,
    apply,
    uploads,
    jumpToIssue,
    change,
    issueList: {
      hasFiles,
      report,
      setFilter,
      filter,
      visibleIssues,
      jumpToIssue,
    },
    fileEditor: {
      currentFile,
      currentSummary,
      activeLine,
      editorMode,
      setEditorMode,
      busy,
      smartFixFile,
      fix,
      setFix,
      setActiveLine,
      jumpToIssue,
      currentPreview,
      currentLineIssues,
      editorRef,
      change,
    },
  };
}
