import { spawnSync } from "node:child_process";
import {
  ALGORITHM_IDS,
  type Run,
  type Progress,
  type Failure,
} from "../../../../shared/contracts";
import { scenario } from "../../../src/rl/training/dataset";
import { parseBatch } from "../../../src/scheduling/validation/solver-schema";
import { runBatch } from "../../../src/runtime/solve-batch";
import * as graphs from "../../../src/scheduling/graph/conflicts";
import * as policies from "../../../src/rl/inference/optimize";

function sample() {
  const slots = ["C1", "C2"];
  return {
    semesterId: "HK01",
    catalogVersion: 7,
    courses: [
      {
        courseId: "DB",
        name: "Cơ sở dữ liệu",
        enrolled: 2,
        requireLab: true,
        durationMinutes: 90,
      },
      { courseId: "WEB", name: "Lập trình Web", enrolled: 2 },
    ],
    enrollments: [
      { courseId: "DB", studentId: "S1" },
      { courseId: "DB", studentId: "S2" },
      { courseId: "WEB", studentId: "S2" },
      { courseId: "WEB", studentId: "S3" },
    ],
    slots: slots.map((slotId, i) => ({
      slotId,
      date: "2026-12-21",
      time: i ? "13:30" : "07:30",
      maxRooms: 2,
      invigilators: 4,
    })),
    rooms: [
      {
        roomId: "A101",
        building: "A",
        capacity: 25,
        lab: true,
        availableSlotIds: slots,
      },
      { roomId: "B201", building: "B", capacity: 40, availableSlotIds: slots },
    ],
  };
}
type SolverResult = { type: "result"; message: string; runs: Run[] };
function invoke(data: unknown, error: true, dir?: string): Failure;
function invoke(data: unknown, error?: false, dir?: string): SolverResult;
function invoke(data: unknown, error = false, dir = "config/registry") {
  const child = spawnSync(
    process.execPath,
    ["dist/src/engine/src/runtime/solve-batch.js"],
    {
      input: Buffer.isBuffer(data) ? data : "\uFEFF" + JSON.stringify(data),
      encoding: "utf8",
      timeout: 30000,
      env: { ...process.env, RL_MODEL_DIR: dir, PATH: "" },
    },
  );
  if (child.status !== (error ? 1 : 0))
    throw Error(child.stderr + child.stdout);
  const lines = child.stdout
    .trim()
    .split(/\r?\n/)
    .map((s: string) => JSON.parse(s) as unknown);
  const last = lines.pop() as SolverResult | Failure;
  expect(last.type).toBe(error ? "error" : "result");
  expect(last.message).toBeTruthy();
  if (last.type === "result") {
    const progress = lines as Progress[];
    expect(
      progress.every(
        (r) => r.type === "progress" && r.total === last.runs.length,
      ),
    ).toBe(true);
    expect(progress.map((r) => r.finished)).toEqual([
      0,
      0,
      ...last.runs.map((_, i) => i + 1),
    ]);
  }
  return last;
}
test("loads the graph and policy only once for four jobs", async () => {
  const graph = jest.spyOn(graphs, "conflicts"),
    policy = jest.spyOn(policies, "loadPolicy");
  let runs: Run[] = [];
  try {
    await runBatch({ snapshot: sample(), config: { enableRl: true } }, (e) => {
      if (e.type === "result") runs = e.runs;
    });
    expect(graph).toHaveBeenCalledTimes(1);
    expect(policy).toHaveBeenCalledTimes(1);
    expect(runs).toHaveLength(4);
    expect(runs.every((r) => r.status === "SUCCEEDED")).toBe(true);
  } finally {
    graph.mockRestore();
    policy.mockRestore();
  }
});
test("default jobs run with an empty PATH and without HTTP", () => {
  const { runs } = invoke({ snapshot: sample() });
  expect(runs.map((r) => r.algorithm + r.seed).sort()).toEqual([
    "DSATUR17",
    "DSATUR31",
    "WP17",
    "WP31",
  ]);
  for (const run of runs) {
    expect(run).toMatchObject({
      status: "SUCCEEDED",
      reason: "RL_DISABLED",
      finalPenalty: 4,
      slotsUsed: 2,
    });
    expect(
      run.schedule!.find((x) => x.courseId === "DB")!.rooms[0].roomId,
    ).toBe("A101");
  }
});
test("nine algorithms share the same release and respect configured weights", () => {
  const { runs } = invoke({
    snapshot: sample(),
    config: {
      algorithms: ALGORITHM_IDS,
      seeds: [0],
      enableRl: true,
      maxRlSteps: 2,
      weights: [2, 1, 3, 4],
    },
  });
  expect(new Set(runs.map((r) => r.algorithm))).toEqual(new Set(ALGORITHM_IDS));
  for (const r of runs) {
    expect(r).toMatchObject({
      status: "SUCCEEDED",
      reason: "NO_STRICT_IMPROVEMENT",
      finalPenalty: 3,
    });
    expect(r.rlSteps).toBeLessThanOrEqual(2);
    expect(r.modelVersion).toMatch(/^dqn-/);
  }
});
test("missing registry preserves the schedule", () => {
  const r = invoke(
    {
      snapshot: sample(),
      config: { algorithms: ["WP"], seeds: [17], enableRl: true },
    },
    false,
    "src/engine/tests/scheduling/no-model",
  ).runs[0];
  expect(r).toMatchObject({
    reason: "MODEL_NOT_READY",
    optimization: "BASELINE_KEPT",
  });
  expect(r.schedule).toHaveLength(2);
});
test("reports course, slot and field for infeasible requests", () => {
  const s = sample();
  const fail = (snapshot: unknown, config = {}) =>
    invoke({ snapshot, config }, true);
  const issue = fail({
    ...s,
    courses: s.courses.map((c) => ({ ...c, allowedSlotIds: ["C1"] })),
  });
  expect(issue).toMatchObject({
    code: "SHARED_FIXED_SLOT",
    line: 1,
    source: "grid",
    field: "allowedSlotIds",
  });
  for (const text of ["DB", "WEB", "C1", "sinh viên chung"])
    expect(issue.message).toContain(text);
  expect(fail(s, { roomIds: ["B201"] }).message).toContain("DB");
  for (const durationMinutes of [500, 601]) {
    const courses = [
      { ...s.courses[0], lecturer: null, durationMinutes: null },
      { ...s.courses[1], allowedSlotIds: ["C1"], durationMinutes },
    ];
    expect(fail({ ...s, courses })).toMatchObject({
      line: 2,
      field: "durationMinutes",
      code: durationMinutes === 500 ? "NO_DURATION_SLOT" : "INVALID_COURSE",
    });
  }
});
test("lecturer and explicit conflicts also work with no registrations", () => {
  const s = sample();
  const courses = [
    { ...s.courses[0], conflictIds: ["WEB"], lecturer: "Nguyễn Minh" },
    { ...s.courses[1], lecturer: "" },
    { courseId: "M3", name: "Toán", lecturer: "NGUYỄN MINH", enrolled: 24 },
  ];
  const rows = invoke({ snapshot: { ...s, enrollments: [], courses } }).runs[0]
    .schedule!;
  const first = rows.find((r) => r.courseId === "DB")!;
  expect(rows.filter((r) => r.slotId === first.slotId)).toHaveLength(1);
});
test("invalid configuration, malformed JSON and invalid dates", () => {
  for (const config of [
    { seeds: [1, 1] },
    { algorithms: ["BAD"] },
    { limitMs: 99 },
    {
      algorithms: ALGORITHM_IDS,
      seeds: Array.from({ length: 27 }, (_, i) => i),
    },
  ])
    expect(() => parseBatch({ snapshot: sample(), config })).toThrow();
  expect(invoke(Buffer.from([255]), true).message).toContain("UTF-8");
  const { snapshot } = scenario(11, 17);
  snapshot.slots[0].date = "2026-02-29";
  expect(
    invoke({ snapshot: { ...sample(), ...snapshot } }, true).message,
  ).toContain("Ngày thi");
});
test("skipped exact search explains the 16 course limit", () => {
  const courses = Array.from({ length: 17 }, (_, i) => ({
    courseId: "M" + i,
    name: "Môn " + i,
    enrolled: 20,
  }));
  const slots = courses.map((_, i) => ({
    slotId: "C" + i,
    date: "2026-12-" + String(i + 1).padStart(2, "0"),
    time: "07:30",
    invigilators: 2,
    maxRooms: 1,
  }));
  const rooms = [
    {
      roomId: "R",
      capacity: 35,
      building: "A",
      availableSlotIds: slots.map((s) => s.slotId),
    },
  ];
  const last = invoke({
    snapshot: { ...sample(), courses, slots, rooms, enrollments: [] },
    config: { algorithms: ["EXACT"], seeds: [1] },
  });
  expect(last.runs[0].status).toBe("SKIPPED");
  expect(last.message).toContain("16 môn");
});
