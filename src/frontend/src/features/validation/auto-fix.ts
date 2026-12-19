import type { Draft } from "../../app/navigation";
import { iso, plain, splitCodes, parseAsciiInt } from "../../utils/format";
import { dmy as normalizedDmy } from "../../../../shared/validation/date";
import {
  courseField,
  columnKey as colKey,
} from "../../../../shared/validation/csv-fields";
import { COURSE_LIMIT } from "../../../../shared/constants/limits";
import { type FileSlotIndex, TIME_RE } from "./validation.types";
import { parseCsvPhysical, escapeCsvCell } from "./csv";

function normalizeDateToken(raw: string): string {
  const s = raw.trim();
  const day = iso(s);
  if (day) return normalizedDmy(day);
  const isoMatch = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (isoMatch) {
    const candidate = `${isoMatch[3].padStart(2, "0")}/${isoMatch[2].padStart(2, "0")}/${isoMatch[1]}`;
    if (iso(candidate)) return candidate;
  }
  const dmyMatch = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (dmyMatch) {
    const candidate = `${dmyMatch[1].padStart(2, "0")}/${dmyMatch[2].padStart(2, "0")}/${dmyMatch[3]}`;
    if (iso(candidate)) return candidate;
  }
  return s;
}

function normalizeTimeToken(raw: string): string {
  const s = raw.trim();
  if (TIME_RE.test(s)) return s;
  const m = /^(\d{1,2})[:hH.](\d{1,2})$/.exec(s);
  if (m) {
    const hh = m[1].padStart(2, "0");
    const mm = m[2].padStart(2, "0");
    const candidate = `${hh}:${mm}`;
    if (TIME_RE.test(candidate)) return candidate;
  }
  return s;
}

function normalizeLabToken(raw: string): string {
  const s = plain(raw.trim());
  if (!s) return raw.trim();
  if (["1", "true", "co", "yes", "x"].includes(s)) return "1";
  if (["0", "false", "khong", "no"].includes(s)) return "0";
  return raw.trim();
}

export function autoFixStagedFile(
  slot: FileSlotIndex,
  raw: string,
): { text: string; fixedCount: number } {
  let fixedCount = 0;

  if (slot === 3) {
    const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/);
    let pKind = "edge";
    let nVertices = 0;
    let hasHeader = false;
    const comments: string[] = [];
    const edges: [number, number][] = [];
    const seen = new Set<string>();

    for (const line of lines) {
      const parts = line.trim().split(/\s+/).filter(Boolean);
      if (!parts.length) continue;
      if (parts[0] === "c") {
        comments.push(parts.join(" "));
        continue;
      }
      if (parts[0] === "p" && !hasHeader && parts.length >= 3) {
        const n = parseAsciiInt(parts[2], 1, COURSE_LIMIT);
        if (n !== null) {
          hasHeader = true;
          pKind = parts[1] === "col" ? "col" : "edge";
          nVertices = n;
          continue;
        }
      }
      if (parts[0] === "e" && parts.length === 3 && nVertices > 0) {
        const u = parseAsciiInt(parts[1], 1, nVertices);
        const v = parseAsciiInt(parts[2], 1, nVertices);
        if (u !== null && v !== null) {
          if (u === v) {
            fixedCount++;
            continue;
          }
          const a = Math.min(u, v);
          const b = Math.max(u, v);
          const key = `${a}-${b}`;
          if (seen.has(key)) {
            fixedCount++;
            continue;
          }
          seen.add(key);
          edges.push([u, v]);
        }
      }
    }

    if (!hasHeader) {
      const trimmed = lines
        .map((l) => l.trim())
        .filter(Boolean)
        .join("\n");
      if (trimmed !== raw.trim()) fixedCount++;
      return { text: trimmed, fixedCount };
    }

    const rebuilt = [
      ...comments,
      `p ${pKind} ${nVertices} ${edges.length}`,
      ...edges.map(([u, v]) => `e ${u} ${v}`),
    ].join("\n");
    if (rebuilt !== raw.replace(/^\uFEFF/, "").trim()) fixedCount++;
    return { text: rebuilt, fixedCount };
  }

  const { records, syntaxIssues } = parseCsvPhysical(raw);
  if (syntaxIssues.length > 0 || !records.length) {
    return { text: raw, fixedCount: 0 };
  }

  const headerCells = records[0].cells.map((c) => c.trim());
  const keys = headerCells.map(colKey);

  const outRows: string[][] = [headerCells];

  for (const rec of records.slice(1)) {
    const nextCells = rec.cells.map((cell, idx) => {
      let val = cell.trim();
      const k = keys[idx] ?? "";
      const mapped = courseField(k) ?? k;

      if (k === "ngay_thi") {
        const norm = normalizeDateToken(val);
        if (norm !== val) {
          val = norm;
          fixedCount++;
        }
      } else if (k === "gio_bat_dau") {
        const norm = normalizeTimeToken(val);
        if (norm !== val) {
          val = norm;
          fixedCount++;
        }
      } else if (mapped === "requireLab" || k === "phong_may") {
        const norm = normalizeLabToken(val);
        if (norm !== val) {
          val = norm;
          fixedCount++;
        }
      } else if (
        mapped === "allowedSlotIds" ||
        mapped === "conflictIds" ||
        k === "ca_mo_phong"
      ) {
        if (val) {
          const unique = [...new Set(splitCodes(val.replace(/\|/g, " ")))];
          const joined = unique.join("|");
          if (joined !== val) {
            val = joined;
            fixedCount++;
          }
        }
      }
      if (val !== cell) fixedCount++;
      return val;
    });
    outRows.push(nextCells);
  }

  const rebuilt = outRows.map((r) => r.map(escapeCsvCell).join(",")).join("\n");
  if (rebuilt !== raw.replace(/^\uFEFF/, "").trim() && fixedCount === 0) {
    fixedCount = 1;
  }
  return { text: rebuilt, fixedCount };
}

export function autoFixDraft(draft: Draft): {
  draft: Draft;
  fixedCount: number;
} {
  let fixedCount = 0;

  const slots = draft.slots.map((s) => {
    const slotId = s.slotId.trim();
    const date = normalizeDateToken(s.date);
    const time = normalizeTimeToken(s.time);
    const invigilators = s.invigilators.trim();
    const maxRooms = s.maxRooms.trim();
    if (
      slotId !== s.slotId ||
      date !== s.date ||
      time !== s.time ||
      invigilators !== s.invigilators ||
      maxRooms !== s.maxRooms
    ) {
      fixedCount++;
    }
    return { slotId, date, time, invigilators, maxRooms };
  });

  const rooms = draft.rooms.map((r) => {
    const roomId = r.roomId.trim();
    const building = r.building.trim().replace(/\s+/g, " ");
    const capacity = r.capacity.trim();
    const availableSlotIds = [...new Set(splitCodes(r.availableSlotIds))].join(
      ", ",
    );
    if (
      roomId !== r.roomId ||
      building !== r.building ||
      capacity !== r.capacity ||
      availableSlotIds !== r.availableSlotIds
    ) {
      fixedCount++;
    }
    return { ...r, roomId, building, capacity, availableSlotIds };
  });

  const courses = draft.courses.map((c) => {
    const courseId = c.courseId.trim();
    const name = c.name.trim().replace(/\s+/g, " ");
    const lecturer = c.lecturer.trim().replace(/\s+/g, " ");
    const durationMinutes = c.durationMinutes.trim();
    const allowedSlotIds = [...new Set(splitCodes(c.allowedSlotIds))].join(
      ", ",
    );
    const conflictList = [...new Set(splitCodes(c.conflictIds))].filter(
      (id) => id !== courseId,
    );
    const conflictIds = conflictList.join(", ");
    const studentList = [...new Set(splitCodes(c.studentIds))];
    const studentIds = studentList.join(", ");
    let enrolled = c.enrolled.trim();
    if (studentList.length > 0 && enrolled !== String(studentList.length)) {
      enrolled = String(studentList.length);
    }
    if (
      courseId !== c.courseId ||
      name !== c.name ||
      lecturer !== c.lecturer ||
      durationMinutes !== c.durationMinutes ||
      allowedSlotIds !== c.allowedSlotIds ||
      conflictIds !== c.conflictIds ||
      studentIds !== c.studentIds ||
      enrolled !== c.enrolled
    ) {
      fixedCount++;
    }
    return {
      ...c,
      courseId,
      name,
      lecturer,
      durationMinutes,
      allowedSlotIds,
      conflictIds,
      studentIds,
      enrolled,
    };
  });

  return {
    draft: { ...draft, slots, rooms, courses },
    fixedCount,
  };
}
