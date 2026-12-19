import type { Draft, EditorView, Upload } from "../../app/navigation";

type IssueSeverity = "error" | "warning";
export type FileSlotIndex = 0 | 1 | 2 | 3;

export interface FileIssue {
  slot: FileSlotIndex;
  fileName: string;
  severity: IssueSeverity;
  line?: number;
  column?: string;
  code: string;
  message: string;
  hint?: string;
}

export interface FileSlotSummary {
  slot: FileSlotIndex;
  fileName: string;
  formatLabel: string;
  rowCount: number;
  errorCount: number;
  warningCount: number;
  issues: FileIssue[];
}

export interface StagedFilesReport {
  summaries: (FileSlotSummary | null)[];
  issues: FileIssue[];
  errorCount: number;
  warningCount: number;
}

export interface DraftIssue {
  id: string;
  severity: IssueSeverity;
  view: EditorView;
  row?: number;
  field?: string;
  title: string;
  message: string;
}

export interface DraftHealthReport {
  issues: DraftIssue[];
  errorCount: number;
  warningCount: number;
  byView: Record<EditorView, { errors: number; warnings: number }>;
  cellMap: Map<string, DraftIssue>;
  rowMap: Map<string, DraftIssue[]>;
  stats: {
    totalSeats: number;
    maxCourseSeats: number;
    maxSlotSeats: number;
    maxLabSlotSeats: number;
    labCourses: number;
    labRooms: number;
    conflictEdges: number;
  };
}

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export interface StageContext {
  uploads: (Upload | null)[];
  summaries: (FileSlotSummary | null)[];
  push: (issue: FileIssue) => void;
}
export interface DraftContext {
  draft: Draft;
  add: (issue: Omit<DraftIssue, "id">) => void;
}
