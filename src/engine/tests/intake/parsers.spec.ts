import { ExportService } from "../../../backend/src/modules/export/export.service";
import { EngineClient } from "../../../backend/src/infrastructure/engine/engine-client.service";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, delimiter } from "node:path";
import { spawnSync } from "node:child_process";
import { solve } from "../../src/scheduling/algorithms/registry";
import { prepare } from "../../src/scheduling/problem";
import { parseCol } from "../../src/intake/parsers/dimacs";
import { readCourses } from "../../src/intake/parsers/registrations";
import { parseStuCrs } from "../../src/intake/parsers/stu-crs";
import { verifyExports } from "../../../../scripts/tools/check-exports";
import { intake } from "../../src/intake/intake";

test("STU/CRS reconciles counts and rejects duplicate and missing registrations", () => {
  expect(parseStuCrs("1 2\n2", "1 1\n2 2").enrollments).toHaveLength(3);
  for (const stu of ["1 2", "1 1\n2", "1 2\n3", ""])
    expect(() => parseStuCrs(stu, "1 1\n2 2")).toThrow();
});
test("COL sorts edge pairs and rejects self conflicts", () => {
  expect(parseCol("c example\np edge 3 1\ne 3 1")).toEqual({
    vertices: 3,
    edges: [[1, 3]],
  });
  expect(() => parseCol("p edge 3 1\ne 1 1")).toThrow();
});
test("registration parser supports quoted names and rejects duplicates", () => {
  const raw =
    'ma_sv,ma_mon,ten_mon,ca_cho_phep,phong_may\nS1,WEB,"Web, nâng cao",C1|C2,1';
  expect(readCourses(raw, ["C1", "C2"]).rows[0]).toMatchObject({
    requireLab: true,
    name: "Web, nâng cao",
    studentIds: ["S1"],
  });
  expect(() => readCourses(raw + "\nS1,WEB,Web,,1", ["C1", "C2"])).toThrow();
});
test("conversion CLI produces a BOM CSV, graph JSON and refuses to overwrite files", () => {
  const folder = mkdtempSync(join(tmpdir(), "examdesk-convert-"));
  const path = (name: string) => join(folder, name);
  const run = (...args: string[]) =>
    spawnSync(process.execPath, ["dist/scripts/tools/convert.js", ...args], {
      encoding: "utf8",
      env: { ...process.env, PATH: "" },
    });
  try {
    writeFileSync(path("x.stu"), "\uFEFF1 2\r\n2");
    writeFileSync(path("x.crs"), "1 1\n2 2");
    writeFileSync(path("x.col"), "p col 2 1\ne 2 1");
    expect(
      run(
        "--stu",
        path("x.stu"),
        "--crs",
        path("x.crs"),
        "--out",
        path("out.csv"),
      ).status,
    ).toBe(0);
    const csv = readFileSync(path("out.csv"), "utf8");
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(readCourses(csv, ["C1", "C2"]).rows.map((c) => c.enrolled)).toEqual([
      1, 2,
    ]);
    expect(run("--col", path("x.col"), "--out", path("out.csv")).status).toBe(
      1,
    );
    expect(readFileSync(path("out.csv"), "utf8")).toBe(csv);
    expect(run("--col", path("x.col"), "--out", path("out.json")).status).toBe(
      0,
    );
    expect(JSON.parse(readFileSync(path("out.json"), "utf8"))).toEqual({
      vertices: 2,
      edges: [[1, 2]],
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
test("export audit checks two actual CSVs and catches tampered seat totals", async () => {
  const csv =
    'ma_sv,ma_mon,ten_mon,giang_vien\nS01,A,"Toán, nâng cao",Lan\nS01,B,Web,An';
  const slotCsv =
    "ma_ca,ngay_thi,gio_bat_dau,so_giam_thi,so_phong_toi_da\nC1,04/01/2027,07:30,6,3\nC2,04/01/2027,09:45,6,3";
  const roomCsv = "ma_phong,toa_nha,so_cho\nA1,Nhà A,25";
  const dimacs = "p edge 2 1\ne 1 2";
  const data = intake({ action: "parse", csv, slotCsv, roomCsv, dimacs });
  const catalog = {
    courses: data.rows,
    slots: data.slots!,
    rooms: data.rooms!,
    invigilatorsPerRoom: 2,
    enrollments: data.rows.flatMap((c) =>
      c.studentIds.map((studentId) => ({ studentId, courseId: c.courseId })),
    ),
  };
  const run = solve(prepare(catalog), "DSATUR", 17, 2000);
  const api = new ExportService(new EngineClient());
  const course = await api.csv({ catalog, run, byRoom: false }),
    rooms = await api.csv({ catalog, run, byRoom: true });
  expect(verifyExports(data, course, rooms)).toEqual({
    exams: 2,
    allocations: 2,
    enrolled: 2,
    slots: 2,
  });
  expect(() =>
    verifyExports(data, course, rooms.replace(",1,25", ",2,25")),
  ).toThrow();
  const folder = mkdtempSync(join(tmpdir(), "examdesk-exports-"));
  try {
    const files = [csv, slotCsv, roomCsv, dimacs].map((body, i) => {
      const p = join(folder, "input" + i);
      writeFileSync(p, body);
      return p;
    });
    writeFileSync(join(folder, "external-courses.csv"), course);
    writeFileSync(join(folder, "external-rooms.csv"), rooms);
    const result = spawnSync(
      process.execPath,
      ["dist/scripts/tools/check-exports.js", folder],
      {
        env: {
          ...process.env,
          PATH: "",
          EXAM_SMOKE_INPUT: files.join(delimiter),
        },
        encoding: "utf8",
      },
    );
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
