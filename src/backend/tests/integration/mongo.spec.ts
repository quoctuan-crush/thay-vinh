import { mkdtempSync, existsSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { once } from "node:events";
import { spawnSync } from "node:child_process";
import { HistoryRepository } from "../../src/repositories/history.repository";
import { models } from "../../src/schemas/history";
import { MongoStore, mongoPath } from "../../src/infra/mongo";
import { settings } from "../../src/infra/settings";
import type { Save } from "../../../shared/contracts";

const suite =
  existsSync(mongoPath()) ||
  spawnSync(mongoPath(), ["--version"], { windowsHide: true }).status === 0
    ? describe
    : describe.skip;
suite("isolated MongoDB replica set", () => {
  const original = {
    data: settings.data,
    port: process.env.MONGO_PORT,
    uri: process.env.MONGODB_URI,
  };
  let testFolder: string | undefined;
  let store: MongoStore, repo: HistoryRepository;
  const payload: Save = {
    action: "save",
    id: "trial",
    catalog: {
      invigilatorsPerRoom: 2,
      courses: [],
      enrollments: [],
      rooms: [],
      slots: [],
    },
    config: {
      algorithms: ["WP"],
      weights: [3, 1, 5, 2],
      limitMs: 2000,
      seeds: [17],
      enableRl: false,
      maxRlSteps: 40,
    },
    runs: [{ algorithm: "WP", seed: 17, status: "FAILED" }],
    status: "FAILED",
  };
  beforeAll(async () => {
    const sock = createServer().listen(0, "127.0.0.1");
    await once(sock, "listening");
    const addr = sock.address();
    if (!addr || typeof addr === "string") throw Error("No port");
    process.env.MONGO_PORT = String(addr.port);
    process.env.MONGODB_URI = "";
    testFolder = mkdtempSync(join(tmpdir(), "examdesk-mongo-"));
    settings.data = testFolder;
    sock.close();
    await once(sock, "close");
    store = new MongoStore();
    repo = new HistoryRepository(store);
    await store.connect();
  });
  afterAll(async () => {
    try {
      await store?.onApplicationShutdown();
      if (testFolder)
        rmSync(testFolder, {
          recursive: true,
          force: true,
          maxRetries: 5,
          retryDelay: 200,
        });
    } finally {
      settings.data = original.data;
      for (const [key, value] of Object.entries({
        MONGO_PORT: original.port,
        MONGODB_URI: original.uri,
      })) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
  test("saves an id once and rejects conflicting retries", async () => {
    await repo.save(payload);
    await repo.save(payload);
    await expect(
      repo.save({ ...payload, status: "CANCELLED" }),
    ).rejects.toThrow();
    expect((await repo.list()).items).toHaveLength(1);
    expect((await repo.load(payload.id)).runs).toEqual(payload.runs);
    await repo.remove(payload.id);
    expect((await repo.list()).items).toHaveLength(0);
  });
  test("does not drop a history header if a run is missing", async () => {
    await repo.save({ ...payload, id: "broken" });
    const tables = models(await store.connect());
    await tables.runs.deleteOne({ _id: "broken:0" });
    await expect(repo.remove("broken")).rejects.toThrow();
    expect(await tables.history.exists({ _id: "broken" })).toBeTruthy();
  });
  test("reads a previous snapshot without modifying it", async () => {
    const db = (await store.connect()).db!;
    await db
      .collection<{
        _id: string;
        config: object;
        snapshotId: string;
        runsTotal: number;
        status: string;
        createdAt: Date;
      }>("batches")
      .insertOne({
        _id: "old",
        config: payload.config,
        snapshotId: "snap",
        runsTotal: 1,
        status: "FAILED",
        createdAt: new Date(),
      });
    await db
      .collection<{ _id: string; snapshot: object }>("dataset_snapshots")
      .insertOne({ _id: "snap", snapshot: payload.catalog });
    await db
      .collection("solver_runs")
      .insertOne({ ...payload.runs[0], batchId: "old" });
    expect((await repo.load("legacy:old")).runs).toHaveLength(1);
    expect(() => repo.remove("legacy:old")).toThrow(
      "Lịch sử cũ chỉ cho phép xem.",
    );
  });
});
