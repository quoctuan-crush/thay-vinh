import type { RoomRow } from "../../../app/navigation";
import { code, splitCodes, parseAsciiInt } from "../../../utils/format";
import { nameTooLong } from "../../../../../shared/validation/identifiers";
import { type DraftContext } from "../validation.types";
import type { inspectSlots } from "./slots";

export function inspectRooms(
  { draft, add }: DraftContext,
  { validSlotIds, slotMeta }: ReturnType<typeof inspectSlots>,
  staffPerRoom: number,
) {
  // 2. Inspect Rooms
  const seenRoomIds = new Map<string, number>();
  const validRooms: {
    roomId: string;
    capacity: number;
    lab: boolean;
    available: Set<string>;
  }[] = [];

  if (!draft.rooms.length) {
    add({
      severity: "error",
      view: "rooms",
      title: "Chưa có phòng thi",
      message: "Hãy thêm ít nhất một phòng thi vào bảng Phòng thi.",
    });
  }

  draft.rooms.forEach((r: RoomRow, i: number) => {
    const rid = r.roomId.trim();
    const building = r.building.trim();
    const availList = splitCodes(r.availableSlotIds);

    if (!code.test(rid)) {
      add({
        severity: "error",
        view: "rooms",
        row: i,
        field: "roomId",
        title: `Phòng thi dòng ${i + 1} · Mã phòng sai`,
        message:
          "Mã phòng cần bắt đầu bằng chữ không dấu hoặc số, tối đa 64 ký tự.",
      });
    } else if (seenRoomIds.has(rid)) {
      add({
        severity: "error",
        view: "rooms",
        row: i,
        field: "roomId",
        title: `Phòng thi dòng ${i + 1} · Trùng mã phòng`,
        message: `Mã phòng "${rid}" đã có ở dòng ${seenRoomIds.get(rid)! + 1}.`,
      });
    } else {
      seenRoomIds.set(rid, i);
    }

    if (!building || nameTooLong(building)) {
      add({
        severity: "error",
        view: "rooms",
        row: i,
        field: "building",
        title: `Phòng thi dòng ${i + 1} · Thiếu tòa nhà`,
        message: "Nhập tên tòa nhà từ 1 đến 160 ký tự.",
      });
    }

    const cap = parseAsciiInt(r.capacity, 1, 1_000_000);
    if (cap === null) {
      add({
        severity: "error",
        view: "rooms",
        row: i,
        field: "capacity",
        title: `Phòng thi dòng ${i + 1} · Số chỗ không hợp lệ`,
        message: "Sức chứa phòng phải là số nguyên dương (từ 1 trở lên).",
      });
    }

    let slotsOk = true;
    const seenAvail = new Set<string>();
    for (const sId of availList) {
      if (
        !code.test(sId) ||
        (validSlotIds.size > 0 && !validSlotIds.has(sId))
      ) {
        slotsOk = false;
        add({
          severity: "error",
          view: "rooms",
          row: i,
          field: "availableSlotIds",
          title: `Phòng thi dòng ${i + 1} · Mã ca mở phòng không tồn tại`,
          message: `Ca "${sId}" chưa có trong bảng Ca thi.`,
        });
        break;
      }
      if (seenAvail.has(sId)) {
        slotsOk = false;
        add({
          severity: "error",
          view: "rooms",
          row: i,
          field: "availableSlotIds",
          title: `Phòng thi dòng ${i + 1} · Trùng mã ca`,
          message: `Ca "${sId}" bị lặp lại trong cột Ca mở phòng.`,
        });
        break;
      }
      seenAvail.add(sId);
    }

    if (code.test(rid) && building && cap !== null && slotsOk) {
      validRooms.push({
        roomId: rid,
        capacity: cap,
        lab: r.lab,
        available: availList.length
          ? new Set(availList)
          : new Set(validSlotIds),
      });
    }
  });

  // Precompute per-slot capacity bounds (matching solver/rooms/capacity.ts)
  const effStaff =
    Number.isInteger(staffPerRoom) && staffPerRoom >= 1 ? staffPerRoom : 1;
  const slotCapacity = new Map<
    string,
    {
      roomLimit: number;
      allSeats: number;
      labSeats: number;
      singleMax: number;
      singleLabMax: number;
    }
  >();
  let maxSlotSeats = 0;
  let maxLabSlotSeats = 0;

  for (const [sid, meta] of slotMeta) {
    const openRooms = validRooms
      .filter((r) => r.available.has(sid))
      .sort((a, b) => b.capacity - a.capacity);
    const openLabs = openRooms.filter((r) => r.lab);
    const roomLimit = Math.min(
      meta.maxRooms,
      Math.floor(meta.invigilators / effStaff),
      openRooms.length,
    );
    const labLimit = Math.min(roomLimit, openLabs.length);
    const allSeats = openRooms
      .slice(0, roomLimit)
      .reduce((sum, r) => sum + r.capacity, 0);
    const labSeats = openLabs
      .slice(0, labLimit)
      .reduce((sum, r) => sum + r.capacity, 0);
    const singleMax = roomLimit > 0 && openRooms[0] ? openRooms[0].capacity : 0;
    const singleLabMax = labLimit > 0 && openLabs[0] ? openLabs[0].capacity : 0;

    slotCapacity.set(sid, {
      roomLimit,
      allSeats,
      labSeats,
      singleMax,
      singleLabMax,
    });
    if (allSeats > maxSlotSeats) maxSlotSeats = allSeats;
    if (labSeats > maxLabSlotSeats) maxLabSlotSeats = labSeats;
  }

  return { validRooms, slotCapacity, maxSlotSeats, maxLabSlotSeats };
}
