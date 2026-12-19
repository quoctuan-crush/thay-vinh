import type { Catalog } from "./catalog.types";

export interface PenaltyBreakdown {
  adjacent: number;
  sameDay: number;
  extraRooms: number;
  extraBuildings: number;
}
export interface Config {
  algorithms: string[];
  seeds: number[];
  weights: number[];
  limitMs: number;
  enableRl: boolean;
  maxRlSteps: number;
  roomIds?: string[];
}
export interface Exam {
  courseId: string;
  slotId: string;
  date: string;
  enrolled: number;
  rooms: {
    roomId: string;
    building: string;
    allocated: number;
    capacity: number;
  }[];
}
export interface Run {
  algorithm: string;
  seed: number;
  status: "SUCCEEDED" | "SKIPPED" | "TIMEOUT" | "FAILED";
  reason?: string;
  elapsedMs?: number;
  optimization?: string;
  baselinePenalty?: number;
  penaltyBreakdown?: PenaltyBreakdown;
  finalPenalty?: number;
  slotsUsed?: number;
  modelVersion?: string;
  rlSteps?: number;
  schedule?: Exam[];
}
export type Status = "COMPLETED" | "CANCELLED" | "FAILED";
export interface Batch {
  catalog: Catalog;
  config: Config;
  runs: Run[];
  status: Status;
}
