import { mkdtempSync, existsSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { once } from "node:events";
import { spawnSync } from "node:child_process";
import { HistoryRepository } from "../../src/modules/history/history.repository";
import {
  initializeHistory,
  models,
} from "../../src/modules/history/history.schema";
import {
  MongoStore,
  mongoPath,
} from "../../src/infrastructure/database/mongo.service";
import { settings } from "../../src/config/settings";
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
  test("opens exactly two collections before saving the first batch", async () => {
    const db = await store.connect();
    const names = async () =>
      (await db.db!.listCollections({}, { nameOnly: true }).toArray())
        .map((c) => c.name)
        .sort();
    expect(db.name).toBe("exam_timetabling");
    expect(await names()).toEqual(["native_history", "native_runs"]);
    await initializeHistory(db);
    expect(await names()).toEqual(["native_history", "native_runs"]);
    expect(await repo.list()).toEqual({ items: [] });
    expect(await models(db).runs.collection.indexes()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "batch_run_order", unique: true }),
      ]),
    );
  });
  test("saves an id once and rejects conflicting retries", async () => {
    await repo.save(payload);
    await repo.save(payload);
    await expect(
      repo.save({ ...payload, status: "CANCELLED" }),
    ).rejects.toThrow();
    expect((await repo.list()).items).toHaveLength(1);
    expect(
      await models(await store.connect())
        .runs.findById("trial:0")
        .lean(),
    ).toMatchObject({ batchId: "trial", ordinal: 0 });
    expect((await repo.load(payload.id)).runs).toEqual(payload.runs);
    await repo.remove(payload.id);
    expect((await repo.list()).items).toHaveLength(0);
  });
  test("does not drop a history header if a run is missing", async () => {
    await repo.save({ ...payload, id: "broken" });
    const tables = models(await store.connect());
    await tables.runs.deleteOne({ _id: "broken:0" });
    await expect(repo.load("broken")).rejects.toThrow();
    await expect(repo.save({ ...payload, id: "broken" })).rejects.toThrow();
    await expect(repo.remove("broken")).rejects.toThrow();
    expect(await tables.history.exists({ _id: "broken" })).toBeTruthy();
  });
  test("loads and removes only the requested batch, preserving order and the other batch", async () => {
    const runs = [
      { algorithm: "WP", seed: 31, status: "TIMEOUT" as const },
      ...payload.runs,
    ];
    await repo.save({
      ...payload,
      id: "earlier",
      runs,
      config: { ...payload.config, seeds: [17, 31] },
    });
    await repo.save({ ...payload, id: "later" });
    expect((await repo.load("earlier")).runs).toEqual(runs);
    await repo.remove("earlier");
    expect((await repo.load("later")).runs).toEqual(payload.runs);
    expect(
      await models(await store.connect()).runs.countDocuments({
        batchId: "earlier",
      }),
    ).toBe(0);
    await repo.remove("later");
  });
  test("protects mismatched IDs on load, retry and delete", async () => {
    const data = { ...payload, id: "mismatch" };
    await repo.save(data);
    const repoModels = models(await store.connect());
    await repoModels.runs.updateOne(
      { _id: "mismatch:0" },
      { $set: { batchId: "other" } },
    );
    await expect(repo.load("mismatch")).rejects.toThrow("sai mã đợt");
    await expect(repo.save(data)).rejects.toThrow("sai mã đợt");
    await expect(repo.remove("mismatch")).rejects.toThrow("sai mã đợt");
    expect(await repoModels.history.exists({ _id: "mismatch" })).toBeTruthy();
    expect(await repoModels.runs.exists({ _id: "mismatch:0" })).toBeTruthy();
  });
  test("opens an earlier native run without batchId using its composite key", async () => {
    await repo.save({ ...payload, id: "composite" });
    await models(await store.connect()).runs.updateOne(
      { _id: "composite:0" },
      { $unset: { batchId: "" } },
    );
    expect((await repo.load("composite")).runs).toEqual(payload.runs);
    await repo.remove("composite");
  });
  test("ignores unrelated collections and never mixes them into the current history", async () => {
    const db = (await store.connect()).db!;
    const unrelated = db.collection("batches");
    const before = await repo.list();
    await unrelated.insertOne({ status: "COMPLETED", runsTotal: 1 });
    expect(await repo.list()).toEqual(before);
    expect(await unrelated.countDocuments()).toBe(1);
  });
});
