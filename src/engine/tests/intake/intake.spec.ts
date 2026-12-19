import { spawnSync } from "node:child_process";
import { intake } from "../../src/intake/intake";
import { DataError } from "../../src/intake/validation";

const SLOTS = [{ slotId: "C1" }, { slotId: "C2" }];
const COUNTS =
  "ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,ca_cho_phep,phong_may,dinh\r\nMATH,Toán,25,Nguyễn Minh,90,,0,1\r\nWEB,Lập trình Web,32,Trần Huy,60,C2,1,2";
const ROSTER =
  "ma_sv,ma_mon,ten_mon,giang_vien,thoi_luong,ca_cho_phep,phong_may\r\nSV01,MATH,Toán,Nguyễn Minh,90,,0\r\nSV02,MATH,Toán,Nguyễn Minh,90,,0\r\nSV03,MATH,Toán,Nguyễn Minh,90,,0\r\nSV02,WEB,Lập trình Web,Trần Huy,60,,0\r\nSV04,WEB,Lập trình Web,Trần Huy,60,,0\r\nSV05,WEB,Lập trình Web,Trần Huy,60,,0";
const GRAPH = "﻿c Hai môn phải thi khác ca\r\np edge 2 1\r\ne 1 2";
const TIMES =
  "Mã ca;Ngày thi;Giờ bắt đầu;Số giám thị;Số phòng tối đa\nC2;04/01/2027;09:45;6;3\nC1;04/01/2027;07:30;6;3\nC3;04/01/2027;13:00;6;3\nC4;04/01/2027;15:15;6;3";
const ROOMS =
  "ma_phong,toa_nha,so_cho,phong_may,ca_mo_phong\nA101,A,55,0,\nM101,M,35,1,C2|C4";
const ROW = {
  courseId: "A",
  name: "Toán",
  enrolled: "3",
  lecturer: " Nguyễn   Hà ",
  durationMinutes: "90",
  allowedSlotIds: "C2 | C1",
  studentIds: "SV1, SV2 SV3",
  requireLab: false,
  conflictIds: "",
};
const parse = (csv?: string, dimacs?: string) =>
  intake({ action: "parse", csv, dimacs, slots: SLOTS }).rows;
const validate = (...rows: unknown[]) =>
  intake({ action: "validate", rows, slots: SLOTS }).rows;
function expectError(
  source: string,
  line: number,
  field: string,
  run: () => unknown,
) {
  try {
    run();
    throw Error("Invalid input accepted");
  } catch (error) {
    if (!(error instanceof DataError)) throw error;
    expect(error.details).toMatchObject({ type: "error", source, line, field });
    expect(error.details.message).toBeTruthy();
    expect(error.details.code).toBeTruthy();
  }
}
test("worker reads UTF-8 with BOM and emits one JSON response without external executables", () => {
  function call(input: string) {
    const r = spawnSync(
      process.execPath,
      ["dist/src/engine/src/runtime/intake.worker.js"],
      {
        input,
        encoding: "utf8",
        timeout: 10000,
        env: { ...process.env, PATH: "" },
      },
    );
    expect(r.status).toBe(0);
    expect(r.stderr).toBe("");
    expect(r.stdout.trim().split("\n")).toHaveLength(1);
    return JSON.parse(r.stdout) as unknown;
  }
  expect(
    call(
      "\uFEFF" +
        JSON.stringify({
          action: "parse",
          csv: COUNTS,
          dimacs: GRAPH,
          slots: SLOTS,
        }),
    ),
  ).toMatchObject({ type: "result", rows: [{ lecturer: "Nguyễn Minh" }, {}] });
  expect(call("not json")).toMatchObject({ code: "INVALID_REQUEST" });
  expect(
    call(
      JSON.stringify({
        action: "validate",
        rows: [{ ...ROW, enrolled: "" }],
        slots: SLOTS,
      }),
    ),
  ).toMatchObject({
    type: "error",
    field: "enrolled",
    message: expect.stringContaining("sĩ số"),
  });
});
test("CSV by course, with and without a graph", () => {
  const [first, second] = parse("\uFEFF" + COUNTS, GRAPH);
  expect(first).toEqual({
    courseId: "MATH",
    name: "Toán",
    enrolled: 25,
    lecturer: "Nguyễn Minh",
    durationMinutes: 90,
    requireLab: false,
    studentIds: [],
    allowedSlotIds: ["C1", "C2"],
    conflictIds: ["WEB"],
  });
  expect(second).toMatchObject({
    enrolled: 32,
    allowedSlotIds: ["C2"],
    requireLab: true,
  });
  expect(parse(COUNTS)[0].conflictIds).toEqual([]);
});
test("CSV by registration preserves common students and round-trips through the grid", () => {
  const [a, b] = parse(ROSTER, GRAPH);
  expect(a).toMatchObject({
    studentIds: ["SV01", "SV02", "SV03"],
    enrolled: 3,
    conflictIds: ["WEB"],
  });
  expect(b).toMatchObject({
    studentIds: ["SV02", "SV04", "SV05"],
    enrolled: 3,
    conflictIds: [],
  });
  expect(validate(a, b)).toEqual([a, b]);
});
test("CSV supports aliases, escaped quotes, separators and multiline text", () => {
  const csv =
    'ma_sv,ma_mon,ten_mon\nS1,M1,"Toán, ""nâng cao"""\nS2,M1,"Toán, ""nâng cao"""';
  expect(parse(csv)[0].name).toBe('Toán, "nâng cao"');
  const ext =
    'studentId;courseId;name;allowedSlotIds;requireLab\r\nSV01;WEB;"Web;\r\n2";C1;true';
  expect(parse(ext)[0]).toMatchObject({
    name: "Web;\n2",
    allowedSlotIds: ["C1"],
    requireLab: true,
  });
  expect(parse("Mã môn;Tên môn;Sĩ số\nA;Ngoại ngữ;12")[0].enrolled).toBe(12);
});
test("physical line numbers survive empty lines and quoted newlines", () => {
  const prefix =
    'ma_mon,ten_mon,so_sv\r\n\r\nA,"Dữ liệu\r\nvà cấu trúc",12\r\n';
  for (const [field, suffix] of [
    ["enrolled", "B,Văn,0"],
    ["courseId", "A,Toán,1"],
    ["", 'B,"Văn,1'],
    ["", "B,Văn"],
    ["", 'B,"Văn"x,1'],
  ])
    expectError("CSV", 5, field, () => parse(prefix + suffix));
  expectError("CSV", 4, "studentIds", () =>
    parse("ma_sv,ma_mon,ten_mon\nS1,M,T\n\nS1,M,T"),
  );
  expectError("CSV", 4, "name", () =>
    parse("ma_sv,ma_mon,ten_mon\nS1,M,T\n\nS2,M,V"),
  );
  expectError("CSV", 2, "enrolled", () =>
    parse("ma_sv,ma_mon,ten_mon,so_sv\nS1,A,T,2"),
  );
});
test("bad columns and unknown references", () => {
  for (const raw of ["", "ma_mon,ten_mon", "ma_mon,ten_mon,so_sv"])
    expectError("CSV", 1, "", () => parse(raw));
  expectError("CSV", 1, "courseId", () =>
    parse("ma_mon,courseId,ten_mon,so_sv"),
  );
  expectError("CSV", 2, "allowedSlotIds", () =>
    parse("ma_mon,ten_mon,so_sv,ca_cho_phep\nA,T,1,C3"),
  );
  expectError("CSV", 2, "conflictIds", () =>
    parse("ma_mon,ten_mon,so_sv,mon_xung_dot\nA,T,1,B"),
  );
});
test("explicit vertices preserve CSV order and reverse edges are not duplicated", () => {
  const rows = parse(
    "ma_mon,ten_mon,so_sv,dinh\nN,Ngoại ngữ,20,3\nT,Toán,31,1\nH,Hóa,26,2",
    "p col 3 1\ne 1 2",
  );
  expect(rows.map((r) => r.courseId)).toEqual(["N", "T", "H"]);
  expect(rows.map((r) => r.conflictIds)).toEqual([[], ["H"], []]);
  expect(
    parse(
      "ma_mon,ten_mon,so_sv,mon_xung_dot\nA,Toán,23,\nB,Lý,22,A",
      GRAPH,
    ).map((c) => c.conflictIds),
  ).toEqual([[], ["A"]]);
  for (const suffix of ["", "1"])
    expectError("CSV", 3, "vertex", () =>
      parse("ma_mon,ten_mon,so_sv,dinh\nA,Toán,1,1\nB,Lý,1," + suffix),
    );
});
test("DIMACS alone creates a draft with isolated vertices", () => {
  const rows = parse(undefined, "\uFEFFc ví dụ\r\np col 3 1\r\ne 2 1");
  expect(
    rows.map((c) => [c.courseId, c.enrolled, c.studentIds, c.conflictIds]),
  ).toEqual([
    ["M1", 0, [], ["M2"]],
    ["M2", 0, [], []],
    ["M3", 0, [], []],
  ]);
  expectError("grid", 1, "enrolled", () => validate(...rows));
  for (const r of rows) r.enrolled = 20;
  expect(validate(...rows)).toEqual(rows);
});
test("DIMACS rejects invalid, missing and duplicate edges", () => {
  for (const edge of ["e 0 1", "e 2 2", "e 2 4", "e 1 a", "e 1.5 2", "e 1"])
    expectError("DIMACS", 4, "conflictIds", () =>
      parse(undefined, "p edge 3 1\nc text\n\n" + edge),
    );
  expectError("DIMACS", 3, "conflictIds", () =>
    parse(undefined, "p edge 3 2\ne 1 2\ne 2 1"),
  );
  expectError("DIMACS", 1, "conflictIds", () =>
    parse(undefined, "p edge 3 2\ne 1 2"),
  );
  expectError("DIMACS", 1, "vertex", () => parse(COUNTS, "p edge 4 0"));
  expectError("DIMACS", 1, "", () => parse(undefined, "e 1 2"));
  expectError("DIMACS", 1, "vertex", () => parse(undefined, "p col 10001 0"));
});
test("grid accepts mixed counts and rosters", () => {
  const [left, right] = validate(
    { ...ROW, conflictIds: "B" },
    {
      courseId: "B",
      name: "Số học",
      enrolled: "25",
      lecturer: null,
      durationMinutes: null,
      requireLab: true,
      allowedSlotIds: null,
      conflictIds: null,
      studentIds: null,
    },
  );
  expect(left).toMatchObject({
    lecturer: "Nguyễn Hà",
    studentIds: ["SV1", "SV2", "SV3"],
    conflictIds: ["B"],
  });
  expect(right).toMatchObject({
    studentIds: [],
    lecturer: null,
    allowedSlotIds: ["C1", "C2"],
  });
  expect(right).not.toHaveProperty("durationMinutes");
});
test("grid locates the exact invalid cell", () => {
  expectError("grid", 2, "courseId", () => validate(ROW, ROW));
  for (const [field, value] of [
    ["courseId", "A B"],
    ["name", " "],
    ["lecturer", "x".repeat(161)],
    ["enrolled", "0"],
    ["enrolled", "-1"],
    ["enrolled", "1.5"],
    ["enrolled", null],
    ["durationMinutes", "601"],
    ["durationMinutes", "0"],
    ["allowedSlotIds", "C3"],
    ["allowedSlotIds", "C1, C1"],
    ["conflictIds", "B"],
    ["conflictIds", "Z"],
    ["requireLab", "yes"],
    ["studentIds", "S1|S2"],
    ["studentIds", "S1 S2 S1"],
  ] as const)
    expectError("grid", 2, field, () =>
      validate(ROW, { ...ROW, courseId: "B", [field]: value }),
    );
});
test("multi-file, slots-only and rooms-only imports", () => {
  const data = intake({
    action: "parse",
    slotCsv: TIMES,
    roomCsv: ROOMS,
    csv: ROSTER,
    dimacs: GRAPH,
    slots: [{ slotId: "OLD" }],
  });
  const ids = ["C1", "C2", "C3", "C4"];
  expect(data.slots?.map((s) => s.slotId)).toEqual(ids);
  expect(data.slots?.[0].date).toBe("2027-01-04");
  expect(data.rooms).toMatchObject([
    { availableSlotIds: ids },
    { availableSlotIds: ["C2", "C4"], lab: true },
  ]);
  expect(data.rows).toMatchObject([
    { enrolled: 3, conflictIds: ["WEB"] },
    { allowedSlotIds: ids },
  ]);
  expect(intake({ action: "parse", slotCsv: TIMES }).rows).toEqual([]);
  const only = intake({
    action: "parse",
    roomCsv: "ma_phong,toa_nha,so_cho\nA1,A,36",
    slots: SLOTS,
  });
  expect(only).not.toHaveProperty("slots");
  expect(only.rooms).toMatchObject([
    { lab: false, availableSlotIds: ["C1", "C2"] },
  ]);
});
test("slot and room diagnostics", () => {
  for (const [key, value, source, line, field] of [
    ["slotCsv", TIMES.replace("C3;", "C1;"), "Ca thi", 4, "ma_ca"],
    ["slotCsv", TIMES.replace("09:45", "07:30"), "Ca thi", 3, "gio_bat_dau"],
    ["slotCsv", TIMES.replace("15:15", "24:00"), "Ca thi", 5, "gio_bat_dau"],
    ["slotCsv", TIMES.replaceAll("04/01", "31/02"), "Ca thi", 2, "ngay_thi"],
    ["slotCsv", TIMES.replace("6;3", "-1;3"), "Ca thi", 2, "so_giam_thi"],
    ["slotCsv", TIMES.replace("6;3", "6;0"), "Ca thi", 2, "so_phong_toi_da"],
    ["slotCsv", TIMES.split("C1;")[0], "Ca thi", 2, "ngay_thi"],
    ["roomCsv", ROOMS.replace("M101", "A101"), "Phòng thi", 3, "ma_phong"],
    ["roomCsv", ROOMS.replace("55", "0"), "Phòng thi", 2, "so_cho"],
    ["roomCsv", ROOMS.replace(",1,", ",2,"), "Phòng thi", 3, "phong_may"],
    ["roomCsv", ROOMS.replace("C4", "X"), "Phòng thi", 3, "ca_mo_phong"],
    ["roomCsv", ROOMS.replace("C4", "C2"), "Phòng thi", 3, "availableSlotIds"],
  ] as const)
    expectError(source, line, field, () =>
      intake({
        action: "parse",
        slotCsv: TIMES,
        roomCsv: ROOMS,
        csv: COUNTS,
        [key]: value,
      }),
    );
});
test("20,000 registrations and independent slot lists", () => {
  const rows = parse(
    "ma_sv,ma_mon,ten_mon\n" +
      Array.from(
        { length: 20000 },
        (_, i) => "S" + i + ",M" + (i % 100) + ",Toán",
      ).join("\n"),
  );
  expect(rows).toHaveLength(100);
  expect(
    rows.every((c) => c.enrolled === 200 && c.studentIds.length === 200),
  ).toBe(true);
  rows[0].allowedSlotIds.pop();
  expect(rows[1].allowedSlotIds).toEqual(["C1", "C2"]);
});

test("oversized fields stop at the first physical line of the record", () => {
  const large = "x".repeat(131073);
  for (const value of [large, '"' + large + '"'])
    expectError("CSV", 2, "", () =>
      parse("ma_mon,ten_mon,so_sv\nA," + value + ",1"),
    );
});

test("malformed optional fields cannot silently remove constraints", () => {
  for (const field of ["requireLab", "durationMinutes", "lecturer"])
    for (const bad of [{}, []])
      expectError("grid", 1, field, () => validate({ ...ROW, [field]: bad }));
});
