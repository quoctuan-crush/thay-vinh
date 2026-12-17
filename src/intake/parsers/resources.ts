import type { Room, Slot } from "../../shared/contracts";
import { CODE, COURSE_LIMIT, integer, Location } from "../validation";
import { columnKey, csvRows, toRow } from "./csv";

function* resources(
  raw: string,
  source: string,
  required: string[],
  optional: string[] = [],
) {
  const records = csvRows(raw, source);
  const { loc, cells } = records.next().value ?? {
    loc: new Location(source, 1),
    cells: [],
  };
  const keys = cells.map(columnKey);
  for (const field of required)
    if (!keys.includes(field))
      loc.fail(
        field,
        "Tệp " + source + " thiếu cột " + field + ". Kiểm tra lại ô đã chọn.",
        "MISSING_HEADER",
      );
  for (const key of keys) {
    if (!required.includes(key) && !optional.includes(key))
      loc.fail(key, "Không nhận ra cột " + key + ".", "UNKNOWN_HEADER");
    if (keys.indexOf(key) !== keys.lastIndexOf(key))
      loc.fail(key, "Trùng cột " + key + ".", "DUPLICATE_HEADER");
  }
  const seen = new Set<string>(),
    field = required[0];
  for (const { loc: line, cells } of records) {
    if (keys.length !== cells.length)
      line.fail(
        "",
        "Cần đủ " + keys.length + " cột như dòng tiêu đề.",
        "COLUMN_COUNT",
      );
    const row = toRow(keys, cells),
      id = row[field];
    if (!CODE.test(id))
      line.fail(
        field,
        "Kiểm tra " + field + ". Dùng từ 1 đến 64 ký tự không dấu.",
        "INVALID_ID",
      );
    if (seen.has(id))
      line.fail(
        field,
        "Mã " + id + " đã xuất hiện ở dòng trước.",
        "DUPLICATE_ID",
      );
    if (seen.size >= COURSE_LIMIT)
      line.fail(field, "Mỗi bảng tối đa 10.000 dòng dữ liệu.", "TOO_MANY_ROWS");
    seen.add(id);
    yield { loc: line, row };
  }
  if (!seen.size)
    loc.fail("", "Tệp " + source + " chưa có dòng dữ liệu.", "EMPTY_CSV");
}
function quantity(
  loc: Location,
  row: Record<string, string>,
  key: string,
  min = 1,
) {
  return (
    integer(row[key], min, 1000000) ??
    loc.fail(key, "Nhập " + key + " là số nguyên từ " + min + " đến 1.000.000.")
  );
}
function isoDate(raw: string, loc: Location) {
  const parts = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
  if (parts && parts[3] !== "0000") {
    const day =
      parts[3] +
      "-" +
      parts[2].padStart(2, "0") +
      "-" +
      parts[1].padStart(2, "0");
    if (
      Number.isFinite(Date.parse(day)) &&
      new Date(day).toISOString().slice(0, 10) === day
    )
      return day;
  }
  return loc.fail("ngay_thi", "Nhập ngày thi theo dạng 04/01/2027.");
}
export function readSlots(raw: string): Slot[] {
  const slots: Slot[] = [],
    dates = new Map<string, Map<string, Location>>();
  for (const { loc, row } of resources(raw, "Ca thi", [
    "ma_ca",
    "ngay_thi",
    "gio_bat_dau",
    "so_giam_thi",
    "so_phong_toi_da",
  ])) {
    const date = isoDate(row.ngay_thi, loc),
      time = row.gio_bat_dau;
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))
      loc.fail("gio_bat_dau", "Nhập giờ bắt đầu theo dạng 07:30.");
    const periods = dates.get(date) ?? new Map<string, Location>();
    if (periods.has(time))
      loc.fail(
        "gio_bat_dau",
        "Đã có ca vào ngày và giờ này.",
        "DUPLICATE_TIME",
      );
    if (periods.size >= 6) loc.fail("ngay_thi", "Mỗi ngày tối đa 6 ca.");
    periods.set(time, loc);
    dates.set(date, periods);
    slots.push({
      slotId: row.ma_ca,
      date,
      time,
      invigilators: quantity(loc, row, "so_giam_thi", 0),
      maxRooms: quantity(loc, row, "so_phong_toi_da"),
    });
  }
  for (const periods of dates.values())
    if (periods.size < 2)
      periods
        .values()
        .next()
        .value!.fail("ngay_thi", "Mỗi ngày cần ít nhất 2 ca.");
  return slots.sort(
    (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
  );
}
export function readRooms(raw: string, slots: string[]): Room[] {
  const rooms: Room[] = [],
    ids = new Set(slots);
  for (const { loc, row } of resources(
    raw,
    "Phòng thi",
    ["ma_phong", "toa_nha", "so_cho"],
    ["phong_may", "ca_mo_phong"],
  )) {
    if (!row.toa_nha || [...row.toa_nha].length > 160)
      loc.fail("toa_nha", "Tên tòa nhà cần có từ 1 đến 160 ký tự.");
    const lab = row.phong_may?.toLowerCase() ?? "";
    if (!["", "0", "1", "false", "true"].includes(lab))
      loc.fail("phong_may", "Nhập 1 cho phòng máy hoặc 0 cho phòng thường.");
    const available = loc.codes(row.ca_mo_phong, "availableSlotIds");
    for (const id of available)
      if (!ids.has(id))
        loc.fail(
          "ca_mo_phong",
          "Ca " + id + " chưa có trong bảng Ca thi.",
          "UNKNOWN_SLOT",
        );
    rooms.push({
      roomId: row.ma_phong,
      building: row.toa_nha,
      capacity: quantity(loc, row, "so_cho"),
      lab: lab === "1" || lab === "true",
      availableSlotIds: available.length ? available : [...slots],
    });
  }
  return rooms;
}
