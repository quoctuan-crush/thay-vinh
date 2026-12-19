import type { Batch, Status } from "./scheduling.types";

export interface Save extends Batch {
  id: string;
  action: "save";
}
export interface HistoryEntry {
  id: string;
  createdAt: string;
  status: Status;
  courseCount?: number;
  slotCount?: number;
  runsTotal: number;
  succeeded: number;
}
