import { createApp } from "../../src/main";
import { NestExpressApplication } from "@nestjs/platform-express";
import { MongoStore } from "../../src/infrastructure/database/mongo.service";
import { SchedulingService } from "../../src/modules/scheduling/scheduling.service";
import { HistoryRepository } from "../../src/modules/history/history.repository";
import { CatalogService } from "../../src/modules/catalog/catalog.service";
import { solve } from "../../../engine/src/scheduling/algorithms/registry";
import { prepare } from "../../../engine/src/scheduling/problem";
import type { Catalog, Intake, Result } from "../../../shared/contracts";

let app: NestExpressApplication, url: string;
let catalog: Catalog;
const config = {
  algorithms: ["DSATUR", "WP"],
  seeds: [17, 31],
  limitMs: 10000,
};
function post(path: string, payload: unknown, headers = {}) {
  return fetch(url + "/api/" + path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
}
beforeAll(async () => {
  app = await createApp();
  // This suite must never use a developer's database even if .env is configured.
  jest
    .spyOn(app.get(MongoStore), "connect")
    .mockRejectedValue(new Error("offline"));
  await app.listen(0, "127.0.0.1");
  url = await app.getUrl();
  const d = app.get(CatalogService).sample();
  const slots = d.slots.map((s) => ({
    ...s,
    date: s.date.split("/").reverse().join("-"),
    invigilators: +s.invigilators,
    maxRooms: +s.maxRooms,
  }));
  const rooms = d.rooms.map((r) => ({
    ...r,
    capacity: +r.capacity,
    availableSlotIds: slots.map((s) => s.slotId),
  }));
  const { rows } = (await (
    await post("intake/validate", { slots, rows: d.courses })
  ).json()) as Intake;
  catalog = {
    slots,
    rooms,
    invigilatorsPerRoom: 2,
    courses: rows,
    enrollments: rows.flatMap((c) =>
      c.studentIds.map((studentId) => ({ courseId: c.courseId, studentId })),
    ),
  };
});
afterAll(async () => {
  jest.restoreAllMocks();
  await app?.close();
});
test("documents all 14 HTTP operations and sends request ids", async () => {
  const res = await fetch(url + "/openapi.json");
  const spec = await res.json();
  expect(
    Object.values(spec.paths as Record<string, object>).reduce(
      (n, x) => n + Object.keys(x).length,
      0,
    ),
  ).toBe(14);
  expect(
    (await post("heartbeat", {})).headers.get("x-request-id"),
  ).toBeTruthy();
});
test("heartbeat returns serving PID", async () =>
  expect((await (await post("heartbeat", {})).json()).pid).toBe(process.pid));
test("rejects foreign origin before shutdown", async () =>
  expect(
    (await post("shutdown", {}, { Origin: "https://example.org" })).status,
  ).toBe(403));
test("rejects malformed catalog before streaming", async () => {
  for (const body of [
    { catalog: 1 },
    { catalog: [], config: {} },
    { catalog: {}, extra: true },
    {},
  ])
    expect((await post("solve/stream", body)).status).toBe(400);
});
test("retry accepts only a save, never a delete", async () => {
  expect((await post("storage/retry-save", { action: "delete" })).status).toBe(
    400,
  );
});
test("rejects a forged success without a schedule", async () => {
  const res = await post("storage/retry-save", {
    id: "invalid",
    action: "save",
    catalog,
    config,
    runs: [],
    status: "COMPLETED",
  });
  expect(res.status).toBe(400);
});
test.each(["room", "date", "seats", "missing", "slots", "score", "nested"])(
  "rejects a tampered %s before saving or exporting",
  async (change) => {
    const weights = [10, 3, 5, 4];
    const run = solve(prepare({ ...catalog, weights }), "DSATUR", 17, 5000);
    expect(run.status).toBe("SUCCEEDED");
    const row = run.schedule![0];
    switch (change) {
      case "room":
        row.rooms[0].roomId = "UNKNOWN";
        break;
      case "date":
        row.date = "2000-01-01";
        break;
      case "seats":
        row.rooms[0].allocated++;
        break;
      case "missing":
        run.schedule!.pop();
        break;
      case "slots":
        run.slotsUsed = 0;
        break;
      case "score":
        run.finalPenalty = -1;
        break;
      case "nested":
        Object.assign(row, { rooms: [null] });
        break;
    }
    const options = { algorithms: ["DSATUR"], seeds: [17], weights };
    const save = jest
      .spyOn(app.get(HistoryRepository), "save")
      .mockResolvedValue(undefined);
    try {
      expect(
        (
          await post("storage/retry-save", {
            action: "save",
            status: "COMPLETED",
            id: "check",
            catalog,
            config: options,
            runs: [run],
          })
        ).status,
      ).toBe(400);
      expect(save).not.toHaveBeenCalled();
      expect(
        (
          await post("export/csv", {
            catalog,
            config: { weights },
            run,
            byRoom: true,
          })
        ).status,
      ).toBe(400);
    } finally {
      save.mockRestore();
    }
  },
);
test("checks the selected room pool and custom penalty weights on export", async () => {
  const weights = [10, 3, 5, 4];
  const run = solve(prepare({ ...catalog, weights }), "DSATUR", 17, 5000);
  expect(
    (await post("export/csv", { catalog, run, config: { weights } })).status,
  ).toBe(200);
  const excluded = run.schedule![0].rooms[0].roomId;
  const roomIds = catalog.rooms
    .map((r) => r.roomId)
    .filter((id) => id !== excluded);
  expect(
    (await post("export/csv", { catalog, run, config: { weights, roomIds } }))
      .status,
  ).toBe(400);
});
test("run keys cannot be used as batch IDs", async () => {
  expect(
    (await fetch(url + "/api/history/batch%3A0", { method: "DELETE" })).status,
  ).toBe(400);
});
test("parses CSV and identifies the invalid source line", async () => {
  const res = await post("intake/parse", {
    csv: "ma_mon,ten_mon,so_sv\nM1,Toán,-5",
    slots: catalog.slots,
  });
  expect(res.status).toBe(400);
  expect(await res.json()).toMatchObject({
    type: "error",
    line: 2,
    field: "enrolled",
  });
});
test("imports three CSV files and keeps the common student", async () => {
  const res = await post("intake/parse", {
    csv: "ma_sv,ma_mon,ten_mon\nSV01,M1,Toán\nSV01,M2,Web",
    slotCsv:
      "ma_ca,ngay_thi,gio_bat_dau,so_giam_thi,so_phong_toi_da\nC1,21/12/2026,07:30,6,3\nC2,21/12/2026,13:30,6,3",
    roomCsv: "ma_phong,toa_nha,so_cho,phong_may,ca_mo_phong\nA101,Tòa A,45,0,",
  });
  expect(res.status).toBe(200);
  const data = await res.json();
  expect(
    data.rows.map((row: { studentIds: string[] }) => row.studentIds),
  ).toEqual([["SV01"], ["SV01"]]);
  expect(data.rooms).toHaveLength(1);
});
test("streams 4 results, retries after disconnection and exports both formats", async () => {
  const res = await post("solve/stream", { catalog, config });
  expect(res.headers.get("content-type")).toContain("ndjson");
  const events = (await res.text())
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s));
  expect(
    events.filter((e) => e.type === "progress").length,
  ).toBeGreaterThanOrEqual(4);
  const out = events.at(-1) as Result;
  expect(out.status).toBe("COMPLETED");
  expect(out.runs).toHaveLength(4);
  expect(out.saved).toBe(false);
  expect(out.pendingSave?.id).toBe(out.id);
  const save = jest
    .spyOn(app.get(HistoryRepository), "save")
    .mockResolvedValue(undefined);
  try {
    expect((await post("storage/retry-save", out.pendingSave)).status).toBe(
      200,
    );
    expect(save).toHaveBeenCalledWith(out.pendingSave);
  } finally {
    save.mockRestore();
  }
  for (const byRoom of [true, false]) {
    const result = await post("export/csv", {
      catalog,
      run: out.runs[0],
      byRoom,
    });
    const bytes = Buffer.from(await result.arrayBuffer());
    expect(bytes.subarray(0, 3).toString("hex")).toBe("efbbbf");
    expect(bytes.toString().trim().split("\r\n")).toHaveLength(byRoom ? 8 : 7);
  }
});
test("uses the same verified TensorFlow.js version for every run in the batch", async () => {
  const service = app.get(SchedulingService);
  const previous = process.env.RL_MODEL_DIR;
  process.env.RL_MODEL_DIR = "config/registry";
  try {
    const model = await service.model();
    expect(model.ready).toBe(true);
    const response = await post("solve/stream", {
      catalog,
      config: { ...config, enableRl: true, maxRlSteps: 40 },
    });
    const last: unknown = JSON.parse(
      (await response.text()).trim().split("\n").at(-1)!,
    );
    expect(last).toMatchObject({
      type: "result",
      status: "COMPLETED",
      runs: Array.from({ length: 4 }, () => ({
        status: "SUCCEEDED",
        optimization: "RL_APPLIED",
        modelVersion: model.version,
        finalPenalty: 5,
      })),
    });
  } finally {
    if (previous === undefined) delete process.env.RL_MODEL_DIR;
    else process.env.RL_MODEL_DIR = previous;
  }
});
test("rejects a concurrent batch, then cancels the actual Node.js solver process", async () => {
  const service = app.get(SchedulingService);
  const stream = service.solve({
    catalog,
    config: {
      ...config,
      algorithms: ["GA"],
      seeds: Array.from({ length: 120 }, (_, i) => i),
    },
  });
  try {
    const first = await stream.next();
    expect(first.value.type).toBe("progress");
    const other = await post("solve/stream", { catalog, config });
    expect((await other.json()).type).toBe("error");
    expect((await post("solve/cancel", {})).ok).toBe(true);
    let last;
    for await (const evt of stream) last = evt;
    expect(last).toMatchObject({ status: "CANCELLED", runs: [] });
  } finally {
    service.cancel();
    await stream.return(undefined);
  }
  expect(service.busy).toBe(false);
});

test("rejects invalid nested config before scheduling or opening a stream", async () => {
  const solve = jest.spyOn(app.get(SchedulingService), "solve");
  try {
    for (const config of [
      { algorithms: ["NOPE"] },
      { algorithms: ["WP", "WP"] },
      { seeds: [17, 17] },
      { seeds: [-1] },
      { limitMs: 60001 },
      { maxRlSteps: 0 },
      { weights: [3, 1] },
      { enableRl: "true" },
      { roomIds: [5] },
      { unexpected: true },
      {
        algorithms: ["WP", "FF"],
        seeds: Array.from({ length: 121 }, (_, i) => i),
      },
    ]) {
      const res = await post("solve/stream", { catalog, config });
      expect(res.status).toBe(400);
      expect(res.headers.get("content-type")).toContain("application/json");
      expect(await res.json()).toMatchObject({ type: "error" });
    }
    expect(solve).not.toHaveBeenCalled();
  } finally {
    solve.mockRestore();
  }
});
test("reports malformed arrays before starting the TypeScript solver", async () => {
  for (const patch of [
    { courses: [] },
    { slots: [1] },
    { rooms: null },
    { enrollments: "bad" },
    { invigilatorsPerRoom: 0 },
  ]) {
    expect(
      (await post("solve/stream", { catalog: { ...catalog, ...patch } }))
        .status,
    ).toBe(400);
  }
});
test("partial config uses matching worker and history defaults", async () => {
  const res = await post("solve/stream", {
    catalog,
    config: { algorithms: ["WP"], seeds: [17] },
  });
  const last = JSON.parse((await res.text()).trim().split("\n").at(-1)!);
  expect(last).toMatchObject({
    type: "result",
    status: "COMPLETED",
    saved: false,
    pendingSave: {
      config: {
        weights: [3, 1, 5, 2],
        enableRl: false,
        limitMs: 20000,
        maxRlSteps: 40,
      },
    },
  });
});
test("rejects retry without config, duplicate runs and mismatched seeds before storage", async () => {
  const save = jest
    .spyOn(app.get(HistoryRepository), "save")
    .mockResolvedValue(undefined);
  const run = { algorithm: "WP", seed: 17, status: "FAILED" };
  const data = {
    action: "save",
    id: "retry",
    status: "FAILED",
    catalog,
    config: { algorithms: ["WP"], seeds: [17, 31] },
    runs: [run, run],
  };
  try {
    for (const patch of [
      {},
      { config: undefined },
      { runs: [run] },
      { runs: [run, { ...run, seed: 39 }] },
    ]) {
      expect(
        (await post("storage/retry-save", { ...data, ...patch })).status,
      ).toBe(400);
    }
    expect(save).not.toHaveBeenCalled();
  } finally {
    save.mockRestore();
  }
});
test("publishes nested scheduling DTOs to the API explorer", async () => {
  const spec = await (await fetch(url + "/openapi.json")).json();
  const schemas = spec.components.schemas;
  expect(schemas.SolveDto.properties.config.$ref).toBe(
    "#/components/schemas/ConfigDto",
  );
  expect(schemas.ConfigDto.properties.algorithms.items.enum).toHaveLength(9);
  expect(schemas.CatalogDto.required).toEqual(
    expect.arrayContaining(["courses", "slots", "rooms"]),
  );
});

test("checks all penalty counts on export but accepts an older run without them", async () => {
  const weights = [10, 3, 5, 4];
  const run = solve(prepare({ ...catalog, weights }), "DSATUR", 17, 5000);
  expect(run.penaltyBreakdown).toBeDefined();
  const legacy = { ...run };
  delete legacy.penaltyBreakdown;
  expect(
    (await post("export/csv", { catalog, run: legacy, config: { weights } }))
      .status,
  ).toBe(200);
  const altered = {
    ...run,
    penaltyBreakdown: { ...run.penaltyBreakdown, adjacent: -1 },
  };
  expect(
    (await post("export/csv", { catalog, run: altered, config: { weights } }))
      .status,
  ).toBe(400);
});
