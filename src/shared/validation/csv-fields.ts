export function columnKey(label: string) {
  return label
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("đ", "d")
    .trim()
    .replace(/\s+/gu, "_");
}
export const headers = {
  courseId: ["ma_mon"],
  name: ["ten_mon"],
  studentId: ["ma_sv"],
  enrolled: ["so_sv", "si_so", "so_sinh_vien"],
  lecturer: ["giang_vien"],
  durationMinutes: ["thoi_luong", "so_phut", "thoi_luong_phut"],
  allowedSlotIds: ["ca_cho_phep"],
  requireLab: ["phong_may"],
  vertex: ["dinh", "vertexid"],
  conflictIds: ["mon_xung_dot"],
};
const aliases = new Map<string, string>();
for (const [name, labels] of Object.entries(headers))
  for (const key of [name.toLowerCase(), ...labels]) aliases.set(key, name);
export function courseField(label: string) {
  return aliases.get(columnKey(label));
}
