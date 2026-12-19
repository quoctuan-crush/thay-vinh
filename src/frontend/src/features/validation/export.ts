import type { EditorView } from "../../app/navigation";
import {
  type StagedFilesReport,
  type DraftHealthReport,
} from "./validation.types";
import { escapeCsvCell } from "./csv";

export function exportDiagnosticsCsv(
  fileReport: StagedFilesReport | null,
  draftReport: DraftHealthReport,
): string {
  const rows: string[][] = [
    ["Khu vực", "Bảng / Tệp", "Mức độ", "Dòng", "Cột / Trường", "Chi tiết"],
  ];

  if (fileReport) {
    for (const iss of fileReport.issues) {
      rows.push([
        "Tệp chờ nhập",
        iss.fileName,
        iss.severity === "error" ? "Lỗi" : "Lưu ý",
        iss.line !== undefined ? String(iss.line) : "",
        iss.column ?? "",
        iss.message,
      ]);
    }
  }

  const viewNames: Record<EditorView, string> = {
    courses: "Bảng Môn thi",
    slots: "Bảng Ca thi",
    rooms: "Bảng Phòng thi",
  };
  for (const iss of draftReport.issues) {
    rows.push([
      "Bảng dữ liệu",
      viewNames[iss.view],
      iss.severity === "error" ? "Lỗi" : "Lưu ý",
      iss.row !== undefined ? String(iss.row + 1) : "",
      iss.field ?? "",
      `${iss.title} - ${iss.message}`,
    ]);
  }

  return (
    "\uFEFF" +
    rows.map((r) => r.map(escapeCsvCell).join(",")).join("\r\n") +
    "\r\n"
  );
}
