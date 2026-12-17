import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createApp } from "../../app/main";
import { MongoStore } from "../../src/infra/mongo";
import { HistoryRepository } from "../../src/repositories/history.repository";
import { api, readEvents } from "../../../frontend/src/services/api";
import { imported, prepare } from "../../../frontend/src/services/catalog";
import * as format from "../../../frontend/src/entities/format";
import {
  DEFAULT_CONFIG,
  type Catalog,
  type SolveEvent,
  type Config,
  type Save,
} from "../../../shared/contracts";

let app: Awaited<ReturnType<typeof createApp>>;
const config = { ...DEFAULT_CONFIG, algorithms: ["DSATUR"], seeds: [17] };

beforeAll(async () => {
  app = await createApp();
  // Never connect to a workstation database, even when an .env file exists.
  jest
    .spyOn(app.get(MongoStore), "connect")
    .mockRejectedValue(new Error("offline"));
  await app.listen(0, "127.0.0.1");
  const origin = await app.getUrl();
  const fetchHttp = globalThis.fetch;
  // Node needs an origin for the relative paths that the browser resolves.
  jest.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
    if (typeof input !== "string" || !input.startsWith("/api/"))
      throw Error("Expected a local API route");
    return fetchHttp(origin + input, init);
  });
});

afterAll(async () => {
  try {
    await app?.close();
  } finally {
    jest.restoreAllMocks();
  }
});

async function solve(catalog: Catalog, options: Config = config) {
  const res = await api.solve(catalog, options);
  expect(res.headers.get("content-type")).toContain("application/x-ndjson");
  if (!res.body) throw Error("Expected a stream");
  const events: SolveEvent[] = [];
  for await (const event of readEvents(res.body)) events.push(event);
  return events;
}

function csv(file: string) {
  return readFileSync(join(__dirname, "fixtures", file), "utf8");
}

async function fromCsv(file: string) {
  const draft = await api.sample();
  const data = await api.parse({
    csv: csv(file),
    slotCsv: csv("ca-thi.csv"),
    roomCsv: csv("phong-thi.csv"),
    slots: draft.slots.map(({ slotId }) => ({ slotId })),
  });
  return imported(data, draft, true);
}

describe("sample batch with custom scoring and MongoDB offline", () => {
  let events: SolveEvent[];
  let pending: Save;

  beforeAll(async () => {
    const catalog = await prepare(await api.sample());
    const options = {
      ...config,
      weights: [10, 3, 5, 4],
      roomIds: catalog.rooms.map((r) => r.roomId),
    };
    events = await solve(catalog, options);
    const last = events.at(-1);
    if (last?.type !== "result" || !last.pendingSave)
      throw Error("Missing final result with pending save");
    pending = last.pendingSave;
    expect(pending).toMatchObject({
      id: last.id,
      runs: last.runs,
      catalog,
      config: options,
    });
  });

  test("the React client receives only progress events before the final result", () => {
    const { enrollments } = pending.catalog;
    expect(enrollments).toHaveLength(202);
    expect(new Set(enrollments.map((e) => e.studentId)).size).toBe(164);
    expect(events.slice(0, -1).every((e) => e.type === "progress")).toBe(true);
    expect(events.at(-2)).toMatchObject({
      type: "progress",
      finished: 1,
      total: 1,
    });
    expect(events.at(-1)).toMatchObject({ status: "COMPLETED", saved: false });
    expect(pending.runs[0].schedule).toHaveLength(6);
  });

  test.each([
    { byRoom: false, file: "mon", header: "ma_mon,ten_mon,", count: 6 },
    { byRoom: true, file: "phong", header: "ngay_thi,ma_ca,", count: 7 },
  ])(
    "downloads the $file CSV with its original weights",
    async ({ byRoom, file, header, count }) => {
      const download = jest
        .spyOn(format, "download")
        .mockImplementation(() => {});
      try {
        await api.export(pending, pending.runs[0], byRoom);
        expect(download).toHaveBeenCalledTimes(1);
        const [blob, name] = download.mock.calls[0];
        expect(name).toMatch(new RegExp(`^Lich-theo-${file}-[0-9]{14}\\.csv$`));
        const rows = (await blob.text()).trim().split(/\r?\n/);
        expect(rows[0].startsWith(header)).toBe(true);
        expect(rows.slice(1)).toHaveLength(count);
      } finally {
        download.mockRestore();
      }
    },
  );

  test("the export client includes the room selection and weights for verification", async () => {
    const run = pending.runs[0];
    const occupied = run.schedule![0].rooms[0].roomId;
    const roomIds = pending.catalog.rooms
      .map((r) => r.roomId)
      .filter((id) => id !== occupied);
    for (const changes of [{ roomIds }, { weights: [0, 0, 0, 0] }]) {
      const batch = { ...pending, config: { ...pending.config, ...changes } };
      await expect(api.export(batch, run, false)).rejects.toMatchObject({
        detail: { type: "error" },
      });
    }
  });

  test("retrying offline preserves the batch ID through a subsequent successful save", async () => {
    await expect(api.retry(pending)).rejects.toMatchObject({
      detail: { statusCode: 503 },
    });
    const save = jest
      .spyOn(app.get(HistoryRepository), "save")
      .mockResolvedValue(undefined);
    try {
      await expect(api.retry(pending)).resolves.toEqual({ saved: true });
      expect(save).toHaveBeenCalledWith(pending);
    } finally {
      save.mockRestore();
    }
  });
});

test("an import using duplicate draft slot IDs fails before reading the courses", async () => {
  const input = {
    csv: csv("mon-qua-gio.csv"),
    slots: [{ slotId: "C1" }, { slotId: "C1" }],
  };
  await expect(api.parse(input)).rejects.toMatchObject({
    detail: { type: "error", code: "INVALID_SLOTS" },
  });
  const data = await api.parse({
    ...input,
    slots: [{ slotId: "C1" }, { slotId: "C2" }],
  });
  expect(data.rows).toMatchObject([{ courseId: "M3" }]);
});

test("a grid error keeps its source, code, column and one-based line in the frontend", async () => {
  const draft = await api.sample();
  draft.courses[1].studentIds = "SV01";
  await expect(prepare(draft)).rejects.toMatchObject({
    detail: {
      type: "error",
      source: "grid",
      field: "studentIds",
      code: "ENROLLMENT_MISMATCH",
      line: 2,
    },
  });
});

test("duplicate seeds reject the HTTP request before the frontend opens a stream", async () => {
  const catalog = await prepare(await api.sample());
  await expect(
    api.solve(catalog, { ...config, seeds: [17, 17] }),
  ).rejects.toMatchObject({
    detail: { statusCode: 400, type: "error" },
  });
});

test("CSV imports preserve distinct Vietnamese names through the solver", async () => {
  const catalog = await prepare(await fromCsv("mon-khac-dau.csv"));
  expect(catalog.courses.map((c) => c.lecturer)).toEqual(["Lê An", "Lê Ân"]);
  const last = (await solve(catalog)).at(-1);
  expect(last).toMatchObject({
    type: "result",
    status: "COMPLETED",
    runs: [
      { status: "SUCCEEDED", schedule: [{ slotId: "C1" }, { slotId: "C1" }] },
    ],
  });
});

test("a 90-minute exam in a 60-minute slot produces a terminal NDJSON error", async () => {
  const catalog = await prepare(await fromCsv("mon-qua-gio.csv"));
  const events = await solve(catalog);
  expect(events.at(-1)).toMatchObject({
    type: "error",
    source: "grid",
    field: "durationMinutes",
    code: "NO_DURATION_SLOT",
    line: 1,
  });
  expect(events.some((event) => event.type === "result")).toBe(false);
});
