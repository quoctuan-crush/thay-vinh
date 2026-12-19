import { readFileSync } from "node:fs";
import type { Exam } from "../../../../shared/contracts";
import { Random } from "../../scheduling/algorithms/random";
import type { Snapshot } from "../../scheduling/validation/solver-schema";
import { record } from "../model/registry";

function syntheticSource(id: number) {
  const rng = new Random(id),
    names = Array.from(
      { length: rng.pick([5, 6, 7, 8]) },
      (_, i) => "M" + (i + 1),
    );
  const enrollments: Snapshot["enrollments"] = [];
  names.forEach((courseId, i) => {
    const count = 4 + rng.below(5);
    for (let j = 0; j < count; j++)
      enrollments.push({ studentId: courseId + "-" + j, courseId });
    for (const other of names.slice(0, i)) {
      const shared = rng.random() < 0.47 || i === 1 ? 1 + rng.below(4) : 0;
      for (let j = 0; j < shared; j++)
        for (const name of [courseId, other])
          enrollments.push({
            studentId: courseId + "-" + other + "-" + j,
            courseId: name,
          });
    }
  });
  return { names, enrollments };
}
export function splits(path = "config/manifests/split-manifest.json") {
  const data: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!record(data) || data.source !== "synthetic-v1")
    throw Error("Cần bộ sinh synthetic-v1.");
  const ids = new Set<number>(),
    graphs = new Set<string>();
  function group(values: unknown): number[] {
    if (!Array.isArray(values) || !values.length)
      throw Error("Thiếu tập dữ liệu.");
    return values.map((id: unknown) => {
      if (
        typeof id !== "number" ||
        !Number.isSafeInteger(id) ||
        id < 1 ||
        ids.has(id)
      )
        throw Error("Mã nguồn không hợp lệ hoặc bị trùng.");
      const graph = JSON.stringify(syntheticSource(id));
      if (graphs.has(graph)) throw Error("Trùng đồ thị giữa các nguồn.");
      graphs.add(graph);
      ids.add(id);
      return id;
    });
  }
  return {
    source: data.source,
    TRAIN: group(data.TRAIN),
    VAL: group(data.VAL),
    TEST: group(data.TEST),
  };
}
export function scenario(id: number, variant: number) {
  const { names, enrollments } = syntheticSource(id);
  const rng = new Random(id * 10000 + variant);
  const slots = Array.from(
    { length: 2 * Math.ceil(names.length / 2) },
    (_, i) => ({
      slotId: "S" + (i + 1),
      date: new Date(Date.UTC(2026, 11, 21 + Math.floor(i / 2)))
        .toISOString()
        .slice(0, 10),
      time: i % 2 ? "14:00" : "08:00",
      invigilators: 6,
      maxRooms: 3,
    }),
  );
  const ids = slots.map((s) => s.slotId);
  const rooms = ["A101", "B101", "C101"].map((roomId) => ({
    roomId,
    building: roomId[0],
    capacity: 50,
    lab: false,
    availableSlotIds: ids,
  }));
  const courses = names.map((courseId) => ({
    courseId,
    name: courseId,
    allowedSlotIds: ids,
    requireLab: false,
  }));
  const snapshot: Snapshot = {
    courses,
    slots,
    rooms,
    enrollments,
    weights: [3, 1, 5, 2],
    invigilatorsPerRoom: 2,
  };
  const order = [...slots];
  rng.shuffle(order);
  const initial: Exam[] = names.map((courseId, i) => {
    const enrolled = enrollments.filter((e) => e.courseId === courseId).length;
    const parts =
      rng.random() < 0.35
        ? [Math.floor(enrolled / 2), Math.ceil(enrolled / 2)]
        : [enrolled];
    return {
      courseId,
      enrolled,
      slotId: order[i].slotId,
      date: order[i].date,
      rooms: parts.map((allocated, j) => ({
        roomId: rooms[j].roomId,
        building: rooms[j].building,
        capacity: 50,
        allocated,
      })),
    };
  });
  return { snapshot, initial };
}
