import { Schema, Connection } from "mongoose";
import type { Save, Run } from "../../../shared/contracts";
type RecordDoc = Omit<Save, "id" | "action" | "runs"> & {
  _id: string;
  createdAt: Date;
  runsTotal: number;
  succeeded: number;
  digest: string;
  semesterId?: string;
};
type RunDoc = Run & { _id: string; ordinal: number };
const historySchema = new Schema<RecordDoc>(
  {
    _id: String,
    createdAt: Date,
    status: String,
    catalog: Schema.Types.Mixed,
    config: Schema.Types.Mixed,
    runsTotal: Number,
    succeeded: Number,
    digest: String,
    semesterId: String,
  },
  { collection: "native_history", versionKey: false, minimize: false },
);
const runSchema = new Schema<RunDoc>(
  {
    _id: String,
    ordinal: Number,
    algorithm: String,
    seed: Number,
    status: String,
    reason: String,
    elapsedMs: Number,
    optimization: String,
    baselinePenalty: Number,
    finalPenalty: Number,
    slotsUsed: Number,
    modelVersion: String,
    rlSteps: Number,
    schedule: { type: [Schema.Types.Mixed], default: undefined },
  },
  { collection: "native_runs", versionKey: false },
);
export function models(db: Connection) {
  return {
    history: db.model("ExamHistory", historySchema),
    runs: db.model("ExamRun", runSchema),
  };
}
