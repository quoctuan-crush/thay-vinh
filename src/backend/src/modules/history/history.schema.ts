import { Schema, Connection } from "mongoose";
import type { Save, Run, PenaltyBreakdown } from "../../../../shared/contracts";

type RecordDoc = Omit<Save, "id" | "action" | "runs"> & {
  _id: string;
  createdAt: Date;
  runsTotal: number;
  succeeded: number;
  digest: string;
};
type RunDoc = Run & { _id: string; batchId: string; ordinal: number };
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
  },
  { collection: "native_history", versionKey: false, minimize: false },
);
const penaltyCount = { type: Number, required: true, min: 0 };
const breakdownSchema = new Schema<PenaltyBreakdown>(
  {
    adjacent: penaltyCount,
    sameDay: penaltyCount,
    extraRooms: penaltyCount,
    extraBuildings: penaltyCount,
  },
  { _id: false },
);
const runSchema = new Schema<RunDoc>(
  {
    _id: String,
    batchId: { type: String, required: true },
    ordinal: { type: Number, required: true, min: 0 },
    algorithm: String,
    seed: Number,
    status: String,
    reason: String,
    elapsedMs: Number,
    optimization: String,
    baselinePenalty: Number,
    finalPenalty: Number,
    penaltyBreakdown: { type: breakdownSchema, default: undefined },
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

// Provision the collections outside transactions, including on an empty installation.
export async function initializeHistory(db: Connection) {
  const { history, runs } = models(db);
  await history.createCollection();
  await runs.createCollection();
  // Older native runs only have a composite _id and remain readable.
  await runs.collection.createIndex(
    { batchId: 1, ordinal: 1 },
    {
      name: "batch_run_order",
      unique: true,
      partialFilterExpression: { batchId: { $type: "string" } },
    },
  );
}
