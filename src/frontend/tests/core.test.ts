import { expect, test, vi } from "vitest";
import { iso, dmy, parseSeeds, classify } from "../src/utils/format";
import { api, readEvents } from "../src/services/api";
import {
  edit,
  current,
  emptyDraft,
  emptyCourse,
  emptyRoom,
  update,
} from "../src/store/exam.store";
import { prepare } from "../src/features/catalog/catalog.service";
test("leap years round-trip", () => {
  expect(iso("01/01/0000")).toBe("");
  expect(iso("29/02/2027")).toBe("");
  expect(dmy(iso("29/02/2028"))).toBe("29/02/2028");
});
test("only unique nonnegative integer seeds", () => {
  expect(parseSeeds("0; 17, 31")).toEqual([0, 17, 31]);
  for (const raw of ["", "a", "-1", "31,31", "2147483648"])
    expect(parseSeeds(raw)).toBeNull();
});
test("classifies all sources, including a Vietnamese CSV header", () => {
  expect(classify("a.csv", "\uFEFFma_mon,ten_mon")).toBe(0);
  expect(classify("a.csv", "Mã ca;Ngày thi")).toBe(1);
  expect(classify("a.csv", "ma_phong,toa_nha")).toBe(2);
  expect(classify("a.col", "p edge 2 1")).toBe(3);
  expect(() => classify("a.csv", "wrong")).toThrow();
});
test("validates resources before issuing a network request", async () => {
  await expect(prepare(emptyDraft())).rejects.toMatchObject({
    view: "courses",
  });
});
test("rejects out-of-range room and slot values before submitting the draft", async () => {
  const d = emptyDraft();
  d.courses = [emptyCourse()];
  d.rooms = [
    { ...emptyRoom(), roomId: "P1", building: "A", capacity: "1000001" },
  ];
  await expect(prepare(d)).rejects.toMatchObject({ view: "rooms", row: 0 });
  d.rooms[0].capacity = "30";
  d.slots[1].maxRooms = "1000001";
  await expect(prepare(d)).rejects.toMatchObject({ view: "slots", row: 1 });
  d.slots[1].maxRooms = "1";
  d.slots[0].invigilators = "1000001";
  await expect(prepare(d)).rejects.toMatchObject({ view: "slots", row: 0 });
});
test("edits invalidate the prepared schedule", () => {
  update({
    prepared: {
      courses: [],
      rooms: [],
      slots: [],
      enrollments: [],
      invigilatorsPerRoom: 2,
    },
  });
  edit({ rooms: [] });
  expect(current().prepared).toBeUndefined();
});
test("decodes Vietnamese byte by byte with a missing trailing newline", async () => {
  const events = [{ type: "progress", message: "Đã xếp" }, { type: "result" }];
  const bytes = new TextEncoder().encode(
    events.map((e) => JSON.stringify(e)).join("\r\n\n"),
  );
  const stream = new ReadableStream({
    start(c) {
      for (const b of bytes) c.enqueue(Uint8Array.of(b));
      c.close();
    },
  });
  const items = [];
  for await (const evt of readEvents(stream)) items.push(evt);
  expect(items).toEqual(events);
  expect(stream.locked).toBe(false);
});
test("encodes the record id and uses DELETE", async () => {
  const mock = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(Response.json({ ok: true }));
  try {
    await api.remove("a/b");
    expect(mock).toHaveBeenCalledWith(
      "/api/history/a%2Fb",
      expect.objectContaining({ method: "DELETE" }),
    );
  } finally {
    mock.mockRestore();
  }
});
