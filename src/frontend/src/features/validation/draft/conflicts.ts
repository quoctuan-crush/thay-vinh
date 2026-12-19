import { type DraftContext } from "../validation.types";
import type { inspectCourses } from "./courses";
import type { inspectRooms } from "./rooms";

type ParsedDraftCourse = ReturnType<
  typeof inspectCourses
>["parsedCourses"][number];
export function inspectConflicts(
  { add }: DraftContext,
  { parsedCourses, seenCourseIds }: ReturnType<typeof inspectCourses>,
  { slotCapacity, validRooms }: ReturnType<typeof inspectRooms>,
) {
  // Cross-reference conflictIds & build conflict graph
  const courseById = new Map(parsedCourses.map((c) => [c.courseId, c]));
  const adj = new Map<string, Set<string>>();
  for (const c of parsedCourses) adj.set(c.courseId, new Set());

  const link = (a: string, b: string) => {
    if (a !== b && adj.has(a) && adj.has(b)) {
      adj.get(a)!.add(b);
      adj.get(b)!.add(a);
    }
  };

  for (const c of parsedCourses) {
    for (const other of c.conflicts) {
      if (!courseById.has(other)) {
        if (!seenCourseIds.has(other)) {
          add({
            severity: "error",
            view: "courses",
            row: c.row,
            field: "conflictIds",
            title: `Môn thi dòng ${c.row + 1} · Không tìm thấy môn xung đột`,
            message: `Mã môn xung đột "${other}" không có trong bảng Môn thi.`,
          });
        }
      } else {
        link(c.courseId, other);
      }
    }
  }

  // Student-shared & lecturer-shared conflict edges
  const studentCourses = new Map<string, string[]>();
  const lecturerCourses = new Map<string, string[]>();
  for (const c of parsedCourses) {
    for (const stu of c.students) {
      const list = studentCourses.get(stu) ?? [];
      for (const prev of list) link(prev, c.courseId);
      list.push(c.courseId);
      studentCourses.set(stu, list);
    }
    if (c.lecturerKey) {
      const list = lecturerCourses.get(c.lecturerKey) ?? [];
      for (const prev of list) link(prev, c.courseId);
      list.push(c.courseId);
      lecturerCourses.set(c.lecturerKey, list);
    }
  }

  // Capacity & Fixed-slot feasibility checks (when slots & rooms are valid)
  if (slotCapacity.size > 0 && validRooms.length > 0) {
    const fixedBySlot = new Map<string, ParsedDraftCourse[]>();
    const hasAnyLab = validRooms.some((r) => r.lab);

    for (const c of parsedCourses) {
      if (c.requireLab && !hasAnyLab) {
        add({
          severity: "error",
          view: "courses",
          row: c.row,
          field: "requireLab",
          title: `Môn "${c.courseId}" thiếu phòng máy`,
          message: `Môn yêu cầu phòng máy nhưng bảng Phòng thi chưa có phòng nào đánh dấu Phòng máy.`,
        });
      } else {
        const domainCaps = c.allowed
          .map((sid) => slotCapacity.get(sid))
          .filter((x): x is NonNullable<typeof x> => Boolean(x));

        if (domainCaps.length > 0) {
          const bestSeats = Math.max(
            ...domainCaps.map((cap) =>
              c.requireLab ? cap.labSeats : cap.allSeats,
            ),
          );
          if (c.enrolled > bestSeats) {
            add({
              severity: "error",
              view: "courses",
              row: c.row,
              field: "enrolled",
              title: `Môn "${c.courseId}" vượt sức chứa phòng/ca`,
              message: `Sĩ số ${c.enrolled} vượt tổng số ghế khả dụng tối đa (${bestSeats} chỗ) trong các ca cho phép (tính theo giới hạn phòng và giám thị).`,
            });
          } else {
            const bestSingle = Math.max(
              ...domainCaps.map((cap) =>
                c.requireLab ? cap.singleLabMax : cap.singleMax,
              ),
            );
            if (c.enrolled > bestSingle && bestSingle > 0) {
              add({
                severity: "warning",
                view: "courses",
                row: c.row,
                field: "enrolled",
                title: `Môn "${c.courseId}" sẽ cần ghép nhiều phòng`,
                message: `Sĩ số ${c.enrolled} lớn hơn phòng đơn lớn nhất (${bestSingle} chỗ) nên bộ giải sẽ tự động tách sang từ 2 phòng trở lên.`,
              });
            }
          }
        }
      }

      if (c.allowed.length === 1) {
        const onlySlot = c.allowed[0];
        const prevFixed = fixedBySlot.get(onlySlot) ?? [];
        for (const other of prevFixed) {
          if (adj.get(c.courseId)?.has(other.courseId)) {
            add({
              severity: "error",
              view: "courses",
              row: c.row,
              field: "allowedSlotIds",
              title: `Xung đột ca cố định (${onlySlot})`,
              message: `Môn "${c.courseId}" và "${other.courseId}" xung đột với nhau nhưng cùng bị khóa cố định vào duy nhất ca ${onlySlot}.`,
            });
          }
        }
        prevFixed.push(c);
        fixedBySlot.set(onlySlot, prevFixed);
      }
    }

    // Global resource bound check (matching solver/graph/bounds.ts)
    if (parsedCourses.length > 0) {
      let totalCapacityAllSlots = 0;
      let totalRoomOpenings = 0;
      for (const cap of slotCapacity.values()) {
        totalCapacityAllSlots += cap.allSeats;
        totalRoomOpenings += cap.roomLimit;
      }
      const totalEnrolled = parsedCourses.reduce((s, c) => s + c.enrolled, 0);
      if (totalEnrolled > totalCapacityAllSlots) {
        add({
          severity: "error",
          view: "rooms",
          title: "Toàn kỳ thiếu tổng số ghế khả dụng",
          message: `Tổng lượt dự thi (${totalEnrolled}) lớn hơn tổng số ghế tối đa mở được trên mọi ca (${totalCapacityAllSlots}). Hãy thêm ca thi, phòng thi hoặc giám thị.`,
        });
      } else if (parsedCourses.length > totalRoomOpenings) {
        add({
          severity: "error",
          view: "slots",
          title: "Toàn kỳ không đủ lượt mở phòng",
          message: `Có ${parsedCourses.length} môn thi nhưng toàn kỳ chỉ mở được tối đa ${totalRoomOpenings} lượt phòng. Hãy tăng giới hạn phòng hoặc giám thị mỗi ca.`,
        });
      }

      // Greedy clique domain bound check (matching solver/graph/bounds.ts)
      const ordered = [...parsedCourses].sort(
        (a, b) => a.allowed.length - b.allowed.length,
      );
      let reportedClique = false;
      for (const start of ordered) {
        if (reportedClique) break;
        const clique = [start];
        const union = new Set(start.allowed);
        let candidates = new Set(adj.get(start.courseId) ?? []);
        while (candidates.size > 0) {
          if (union.size >= clique.length + candidates.size) break;
          let best: ParsedDraftCourse | null = null;
          for (const cid of candidates) {
            const item = courseById.get(cid);
            if (!item) continue;
            if (
              !best ||
              item.allowed.length < best.allowed.length ||
              (item.allowed.length === best.allowed.length &&
                (adj.get(item.courseId)?.size ?? 0) >
                  (adj.get(best.courseId)?.size ?? 0))
            ) {
              best = item;
            }
          }
          if (!best) break;
          clique.push(best);
          for (const s of best.allowed) union.add(s);
          if (union.size < clique.length) {
            reportedClique = true;
            add({
              severity: "error",
              view: "courses",
              row: start.row,
              field: "allowedSlotIds",
              title: `Nhóm ${clique.length} môn xung đột thiếu ca cho phép`,
              message: `Các môn (${clique.map((x) => x.courseId).join(", ")}) đôi một xung đột nhưng chỉ cho phép tổng cộng ${union.size} ca (${[...union].join(", ")}).`,
            });
            break;
          }
          const nextNeighbors = adj.get(best.courseId) ?? new Set<string>();
          candidates = new Set(
            [...candidates].filter((id) => nextNeighbors.has(id)),
          );
        }
      }
    }
  }

  let conflictEdges = 0;
  for (const neighbors of adj.values()) conflictEdges += neighbors.size;
  conflictEdges = Math.floor(conflictEdges / 2);

  return { conflictEdges };
}
