export type CourseRow = {
  courseId: string;
  name: string;
  enrolled: string;
  lecturer: string;
  durationMinutes: string;
  requireLab: boolean;
  allowedSlotIds: string;
  conflictIds: string;
  studentIds: string;
};
export type SlotRow = {
  slotId: string;
  date: string;
  time: string;
  invigilators: string;
  maxRooms: string;
};
export type RoomRow = {
  roomId: string;
  building: string;
  capacity: string;
  lab: boolean;
  availableSlotIds: string;
};
export interface Draft {
  courses: CourseRow[];
  slots: SlotRow[];
  rooms: RoomRow[];
  invigilatorsPerRoom: number;
}

export interface Course {
  courseId: string;
  name: string;
  lecturer?: string | null;
  enrolled: number;
  durationMinutes?: number | null;
  requireLab: boolean;
  allowedSlotIds: string[];
  conflictIds: string[];
}
export interface Slot {
  slotId: string;
  date: string;
  time: string;
  invigilators: number;
  maxRooms: number;
}
export interface Room {
  roomId: string;
  building: string;
  capacity: number;
  lab: boolean;
  availableSlotIds: string[];
}
export interface Catalog {
  invigilatorsPerRoom: number;
  courses: Course[];
  rooms: Room[];
  slots: Slot[];
  enrollments: { studentId: string; courseId: string }[];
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
  semesterId?: string;
}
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
export interface Intake {
  rows: (Course & { studentIds: string[] })[];
  slots?: Slot[];
  rooms?: Room[];
}
export interface Ready {
  dbReady: boolean;
  dbError: string | null;
  rlReady: boolean;
  rlVersion?: string;
}

export const ALGORITHM_IDS = [
  "DSATUR",
  "WP",
  "FF",
  "BF",
  "TABU",
  "SA",
  "GA",
  "ACO",
  "EXACT",
] as const;
export const MAX_RUNS = 240;
export const DEFAULT_CONFIG: Config = {
  algorithms: ["DSATUR", "WP"],
  seeds: [17, 31],
  limitMs: 20000,
  enableRl: false,
  maxRlSteps: 40,
  weights: [3, 1, 5, 2],
};
