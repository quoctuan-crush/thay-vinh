import type { Run, Status } from "./scheduling.types";
import type { Save } from "./history.types";

export interface Failure {
  type: "error";
  message: string;
  field?: string;
  line?: number;
  source?: string;
  code?: string;
}
export interface Progress {
  type: "progress";
  message: string;
  finished: number;
  total: number;
}
export interface Result {
  type: "result";
  id: string;
  message: string;
  status: Status;
  runs: Run[];
  saved: boolean;
  saveError?: string;
  pendingSave: Save | null;
}
export type SolveEvent = Progress | Failure | Result;
export interface Ready {
  dbReady: boolean;
  dbName?: string;
  dbError: string | null;
  rlReady: boolean;
  rlVersion?: string;
}
