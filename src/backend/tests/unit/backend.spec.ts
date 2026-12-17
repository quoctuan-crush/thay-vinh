import { CatalogService, cell } from "../../src/services/catalog.service";
import { localPort } from "../../src/infra/mongo";
import { digest } from "../../src/repositories/history.repository";
import { DEFAULT_CONFIG, type Save } from "../../../shared/contracts";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { port } from "../../src/infra/settings";
describe("Desktop settings", () => {
  test.each([0, 65536, "1e3", "123.5"])("rejects invalid port %s", (v) =>
    expect(() => port(v)).toThrow(),
  );
  test("never replaces missing pinned data with a blank database", () => {
    const data = mkdtempSync(join(tmpdir(), "examdesk-pin-"));
    try {
      writeFileSync(join(data, "native-mongo.port"), "31234");
      expect(() => localPort(data, "")).toThrow();
      expect(localPort(data, "30245")).toBe(30245);
    } finally {
      rmSync(data, { recursive: true, force: true });
    }
  });
});
test("retry digest ignores field order, preserves changes", () => {
  const first: Save = {
    action: "save",
    id: "test",
    config: { ...DEFAULT_CONFIG, seeds: [1], algorithms: ["WP"] },
    catalog: {
      courses: [],
      rooms: [],
      slots: [],
      enrollments: [],
      invigilatorsPerRoom: 2,
    },
    runs: [],
    status: "FAILED",
  };
  const second: Save = {
    ...first,
    config: {
      algorithms: ["WP"],
      seeds: [1],
      weights: first.config.weights,
      maxRlSteps: first.config.maxRlSteps,
      limitMs: first.config.limitMs,
      enableRl: first.config.enableRl,
    },
  };
  expect(digest(first)).toBe(digest(second));
  second.config.seeds = [2];
  expect(digest(first)).not.toBe(digest(second));
});
test("sample preserves registration and resource counts", () => {
  const sample = new CatalogService().sample();
  const ids = sample.courses.flatMap((c) => c.studentIds.split(", "));
  expect([
    sample.courses.length,
    sample.rooms.length,
    sample.slots.length,
    ids.length,
    new Set(ids).size,
  ]).toEqual([6, 3, 4, 202, 164]);
});
test("CSV escapes quoted names, newlines and spreadsheet expressions", () => {
  expect(cell("=A1")).toBe("'=A1");
  expect(cell("  @cmd")).toBe("'  @cmd");
  expect(cell('A,"abc"\n')).toBe('"A,""abc""\n"');
});
