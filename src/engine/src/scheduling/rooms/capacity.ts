import type { Slot } from "../../../../shared/contracts";
import { InputError, type Snapshot } from "../validation/solver-schema";

export function capacity(
  slots: Map<string, Slot>,
  rooms: Map<string, Snapshot["rooms"][number]>,
  ratio: number,
) {
  const open = new Map([...slots.keys()].map((s) => [s, new Set<string>()]));
  if (!Number.isSafeInteger(ratio) || ratio <= 0)
    throw new InputError("Định mức giám thị phải dương.", {
      code: "BAD_RATIO",
    });
  for (const [id, room] of rooms) {
    if (room.capacity <= 0 || room.availableSlotIds.some((s) => !slots.has(s)))
      throw new InputError(
        "Sức chứa hoặc ca mở không hợp lệ tại phòng " + id + ".",
        { code: "INVALID_ROOM" },
      );
    for (const s of room.availableSlotIds) open.get(s)!.add(id);
  }
  const resources = new Map<
    string,
    { open: Set<string>; limit: number; seats: number; labSeats: number }
  >();
  for (const [id, s] of slots) {
    const ids = open.get(id)!;
    const limit = Math.min(
      ids.size,
      s.maxRooms,
      Math.floor(s.invigilators / ratio),
    );
    if (limit < 0)
      throw new InputError("Giới hạn phòng và giám thị phải không âm.", {
        code: "INVALID_SLOT",
      });
    const eligible = [...ids]
      .map((r) => rooms.get(r)!)
      .sort((a, b) => b.capacity - a.capacity);
    const seats = (lab: boolean) =>
      eligible
        .filter((r) => !lab || r.lab)
        .slice(0, limit)
        .reduce((total, r) => total + r.capacity, 0);
    resources.set(id, {
      open: ids,
      limit,
      seats: seats(false),
      labSeats: seats(true),
    });
  }
  return resources;
}
