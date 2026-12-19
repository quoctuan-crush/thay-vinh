import { ALGORITHM_IDS, type Exam } from "../../../../shared/contracts";
import { prepare } from "../../../src/scheduling/problem";
import { solve } from "../../../src/scheduling/algorithms/registry";
import { Random } from "../../../src/scheduling/algorithms/random";
import { precheck } from "../../../src/scheduling/graph/bounds";
import {
  InputError,
  type Snapshot,
} from "../../../src/scheduling/validation/solver-schema";
import { assess, verify } from "../../../src/scheduling/validation/verify";

function fixture(
  sizes = [3, 3],
  seats = [50, 50],
  periods = 2,
  common = 1,
): Snapshot {
  const slots = Array.from({ length: periods }, (_, i) => ({
    slotId: "C" + (i + 1),
    date: "2026-12-" + (21 + Math.floor(i / 2)),
    time: i % 2 ? "13:30" : "07:30",
    invigilators: 2 * seats.length,
    maxRooms: seats.length,
  }));
  const ids = slots.map((s) => s.slotId);
  const courses = sizes.map((_, i) => ({
    courseId: String(i),
    name: "Môn " + i,
    allowedSlotIds: [...ids],
  }));
  const rooms = seats.map((capacity, i) => ({
    roomId: "R" + i,
    building: String(i),
    capacity,
    availableSlotIds: ids,
  }));
  const enrollments = sizes.flatMap((n, i) =>
    Array.from({ length: n }, (_, j) => ({
      courseId: String(i),
      studentId: "SV" + (j < common ? "" : i + "_") + j,
    })),
  );
  return { courses, slots, rooms, enrollments };
}
function invalid(s: Snapshot, code: string) {
  try {
    precheck(prepare(s));
    throw Error("Accepted invalid input");
  } catch (error) {
    expect(error).toBeInstanceOf(InputError);
    expect(error).toMatchObject({ details: { code } });
  }
}
test.each(ALGORITHM_IDS)(
  "%s separates shared students, counts each pair once",
  (method) => {
    const s = fixture(),
      p = prepare(s),
      r = solve(p, method, 17, 2000);
    expect(r).toMatchObject({
      status: "SUCCEEDED",
      slotsUsed: 2,
      finalPenalty: 4,
    });
    expect(assess(p, r.schedule!)).toBe(4);
  },
);
test("packing can fail even with enough seats", () => {
  const s = fixture([55, 50], [60, 45, 35, 30], 2, 0);
  for (const c of s.courses) c.allowedSlotIds = ["C1"];
  Object.assign(s.slots[0], { invigilators: 5, maxRooms: 3 });
  const p = prepare(s);
  expect(p.resources.get("C1")!.seats).toBe(105);
  expect(solve(p, "EXACT", 0, 2000).reason).toBe("INFEASIBLE");
  s.courses[1].allowedSlotIds!.push("C2");
  expect(solve(prepare(s), "EXACT", 0, 2000).status).toBe("SUCCEEDED");
});
test("split rooms, totals and tamper rejection", () => {
  const p = prepare(fixture([12, 95], [50, 50], 2, 12)),
    rows = solve(p, "DSATUR", 0, 2000).schedule!;
  expect(assess(p, rows)).toBe(55);
  expect(verify(p, rows)).toEqual({
    adjacent: 12,
    sameDay: 12,
    extraRooms: 1,
    extraBuildings: 1,
  });
  expect(
    rows.find((r) => r.courseId === "1")!.rooms.map((r) => r.allocated),
  ).toEqual([50, 45]);
  const changes: ((rows: Exam[]) => void)[] = [
    (x) => x.pop(),
    (x) => (x[0] = x[1]),
    (x) => (x[0].slotId = x[1].slotId),
    (x) => (x[0].date = "2026-12-01"),
    (x) => (x[0].enrolled = 900),
    (x) => (x[0].rooms[0].roomId = "x"),
    (x) => (x[0].rooms[0].allocated = 0),
    (x) => (x[0].rooms[0].capacity = 0),
    (x) => (x[0].rooms[0].building = "bad"),
  ];
  for (const change of changes) {
    const copy = structuredClone(rows);
    change(copy);
    expect(assess(p, copy)).toBeNull();
  }
});
test("reserves a lab and rejects closed rooms", () => {
  const s = fixture([20, 19], [20, 50], 2, 0);
  s.rooms[0].lab = true;
  s.courses[1].requireLab = true;
  for (const c of s.courses) c.allowedSlotIds = ["C1"];
  const rows = solve(prepare(s), "FF", 0, 2000).schedule!;
  expect(rows.map((r) => r.rooms[0].roomId)).toEqual(["R1", "R0"]);
  s.rooms[0].availableSlotIds = ["C2"];
  invalid(s, "NO_CAPACITY");
});
test("invigilator and room limits", () => {
  const s = fixture([95]);
  for (const slot of s.slots) slot.invigilators = 3;
  invalid(s, "NO_CAPACITY");
  for (const slot of s.slots)
    Object.assign(slot, { invigilators: 4, maxRooms: 1 });
  invalid(s, "NO_CAPACITY");
});
test("duplicate registrations", () => {
  const s = fixture();
  s.enrollments.push(s.enrollments[0]);
  invalid(s, "DUPLICATE_REGISTRATION");
});
test("clique needs distinct slots in the union of all domains", () => {
  const s = fixture([2, 2, 2], [50, 50], 4, 0);
  s.courses.forEach((c, i) => {
    c.allowedSlotIds = ["C1", "C2"];
    for (const studentId of ["AB", "BC", "CA"][i])
      s.enrollments.push({ studentId, courseId: c.courseId });
  });
  invalid(s, "CLIQUE_CONFLICT");
});
test("time budget and exact size guard", () => {
  expect(solve(prepare(fixture()), "WP", 0, 0).status).toBe("TIMEOUT");
  expect(
    solve(
      prepare(fixture(Array<number>(17).fill(1), [50], 2, 0)),
      "EXACT",
      0,
      2000,
    ).status,
  ).toBe("SKIPPED");
});
test("EXACT agrees with exhaustive room allocation for 60 small instances", () => {
  const rng = new Random(17);
  for (let i = 0; i < 60; i++) {
    const sizes = Array.from(
      { length: 1 + rng.below(3) },
      () => 1 + rng.below(12),
    );
    const seats = Array.from(
      { length: 2 + rng.below(4) },
      () => 1 + rng.below(9),
    );
    const s = fixture(sizes, seats, 2, 0);
    for (const c of s.courses) c.allowedSlotIds = ["C1"];
    const canPack = (remaining: number[], j: number): boolean =>
      j === seats.length
        ? remaining.every((n) => n <= 0)
        : remaining.some((_, k) =>
            canPack(
              remaining.map((n, x) => (x === k ? n - seats[j] : n)),
              j + 1,
            ),
          );
    let solved = false;
    try {
      const p = prepare(s);
      precheck(p);
      solved = solve(p, "EXACT", 0, 2000).status === "SUCCEEDED";
    } catch (e) {
      if (!(e instanceof InputError)) throw e;
    }
    expect(solved).toBe(canPack(sizes, 0));
  }
});
function bySize() {
  const s = fixture();
  s.enrollments = [];
  s.courses[0].enrolled = 22;
  s.courses[1].enrolled = 31;
  return s;
}
test.each(["forward", "reverse", "both", "lecturer"])(
  "hard edge %s never invents common students",
  (kind) => {
    const s = bySize(),
      [a, b] = s.courses;
    if (kind === "forward" || kind === "both") a.conflictIds = ["1"];
    if (kind === "reverse" || kind === "both") b.conflictIds = ["0"];
    if (kind === "lecturer") {
      a.lecturer = " LÊ    Thị  Mai ";
      b.lecturer = "Lê Thị Mai".normalize("NFD");
    }
    const p = prepare(s);
    expect(p.adj.get("0")!.get("1")).toBe(0);
    for (const alg of ALGORITHM_IDS) {
      const run = solve(p, alg, 17, 2000);
      expect(run).toMatchObject({
        status: "SUCCEEDED",
        slotsUsed: 2,
        finalPenalty: 0,
      });
      const rows = run.schedule!;
      expect(assess(p, rows)).toBe(0);
      rows[1].slotId = rows[0].slotId;
      Object.assign(rows[1].rooms[0], { roomId: "R1", building: "1" });
      expect(assess(p, rows)).toBeNull();
    }
    expect(s.enrollments).toHaveLength(0);
    for (const c of s.courses) c.fixedSlotId = "C2";
    invalid(s, "SHARED_FIXED_SLOT");
  },
);
test("overlapping sources count registrations once", () => {
  const s = fixture([3, 3], [50, 50], 2, 2);
  s.courses.forEach((c, i) => {
    c.lecturer = "Lan";
    c.conflictIds = [String(1 - i)];
  });
  expect(solve(prepare(s), "DSATUR", 0, 2000).finalPenalty).toBe(8);
});
test("partial registration by course", () => {
  const s = fixture();
  s.enrollments = s.enrollments.filter((e) => e.courseId === "0");
  s.courses[1].enrolled = 73;
  expect([...prepare(s).sizes.values()]).toEqual([3, 73]);
  expect(solve(prepare(s), "DSATUR", 0, 2000).status).toBe("SUCCEEDED");
  s.courses[0].enrolled = 4;
  invalid(s, "ENROLLMENT_MISMATCH");
  invalid({ ...fixture(), enrollments: [] }, "NO_ENROLLMENTS");
});
test.each([
  [{ conflictIds: ["1", "1"] }, "DUPLICATE_CONFLICT"],
  [{ conflictIds: ["0"] }, "SELF_CONFLICT"],
  [{ conflictIds: ["404"] }, "UNKNOWN_CONFLICT"],
  [{ allowedSlotIds: ["C1", "C1"] }, "DUPLICATE_SLOT"],
  [{ enrolled: 0 }, "INVALID_ENROLLED"],
  [{ enrolled: 2.5 }, "INVALID_ENROLLED"],
  [{ durationMinutes: 0 }, "INVALID_DURATION"],
  [{ durationMinutes: 601 }, "INVALID_DURATION"],
] as const)("rejects %j", (fields, code) => {
  const s = bySize();
  Object.assign(s.courses[0], fields);
  invalid(s, code);
});
test("duration, unsorted slots and midnight", () => {
  const s = fixture([1], [50], 3);
  s.slots[1].time = "09:00";
  s.slots[2].time = "22:30";
  s.slots.reverse();
  const c = s.courses[0];
  c.durationMinutes = 90;
  expect(prepare(s).domains.get("0")).toEqual(["C1", "C2", "C3"]);
  const earlier = solve(prepare(s), "FF", 0, 2000).schedule!;
  c.durationMinutes = 91;
  const p = prepare(s);
  expect(p.domains.get("0")).toEqual(["C2"]);
  expect(assess(p, earlier)).toBeNull();
  for (const alg of ALGORITHM_IDS)
    expect(solve(p, alg, 0, 2000).schedule![0].slotId).toBe("C2");
  for (const id of ["C1", "C3"]) {
    c.fixedSlotId = id;
    invalid(s, "NO_DURATION_SLOT");
  }
});
