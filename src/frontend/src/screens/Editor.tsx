import { useState, useEffect } from "react";
import { Plus, Trash2, CalendarDays, Users, ArrowRight } from "lucide-react";
import {
  current,
  edit,
  emptyCourse,
  emptyRoom,
  update,
  useDesk,
} from "../entities/store";
import { splitCodes } from "../entities/format";
import { labels, editors, type EditorView } from "../types/catalog";
import { navigate } from "../hooks/useExam";
import { Planner } from "../components/Planner";
const fields = {
  courses: [
    ["courseId", "Mã môn"],
    ["name", "Tên môn"],
    ["enrolled", "Sĩ số"],
    ["lecturer", "Giảng viên"],
    ["durationMinutes", "Số phút"],
    ["requireLab", "Phòng máy"],
    ["allowedSlotIds", "Ca cho phép"],
    ["conflictIds", "Môn xung đột"],
  ],
  slots: [
    ["slotId", "Mã ca"],
    ["date", "Ngày thi"],
    ["time", "Giờ bắt đầu"],
    ["invigilators", "Giám thị"],
    ["maxRooms", "Phòng tối đa"],
  ],
  rooms: [
    ["roomId", "Mã phòng"],
    ["building", "Tòa nhà"],
    ["capacity", "Số chỗ"],
    ["lab", "Phòng máy"],
    ["availableSlotIds", "Ca mở phòng"],
  ],
};
export function Editor({ tab }: { tab: EditorView }) {
  const { draft, busy, row: selected, error } = useDesk();
  const rows = draft[tab];
  const index = Math.min(selected, Math.max(0, rows.length - 1));
  const [tools, toggle] = useState(false);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const filtered = rows
    .map((row, i) => ({ row, i }))
    .filter(({ row }) =>
      Object.values(row)
        .join(" ")
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
    );
  const last = Math.max(0, Math.ceil(filtered.length / 50) - 1);
  const start = Math.min(page, last) * 50;
  useEffect(() => {
    if (error) {
      setFilter("");
      setPage(Math.floor(selected / 50));
    }
  }, [error, selected]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggle(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  function add() {
    if (busy) return;
    if (tab === "courses") edit({ courses: [...draft.courses, emptyCourse()] });
    else if (tab === "rooms") edit({ rooms: [...draft.rooms, emptyRoom()] });
    else {
      const last = draft.slots.at(-1);
      let n = rows.length + 1;
      while (draft.slots.some((s) => s.slotId === "C" + n)) n++;
      edit({
        slots: [
          ...draft.slots,
          {
            slotId: "C" + n,
            date: last?.date ?? "",
            time: "",
            invigilators: last?.invigilators ?? "6",
            maxRooms: last?.maxRooms ?? "3",
          },
        ],
      });
    }
    update({ row: rows.length });
    setFilter("");
    setPage(Math.floor(rows.length / 50));
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLInputElement>("tbody tr:last-child input")
        ?.focus(),
    );
  }
  function replace(i: number, patch: Record<string, string | boolean>) {
    const rows = current().draft[tab];
    edit({ [tab]: rows.map((r, k) => (i === k ? { ...r, ...patch } : r)) });
  }
  const course = draft.courses[index];
  return (
    <article>
      <div className="between">
        <div className="tabs">
          {editors.map((key) => (
            <button
              key={key}
              aria-pressed={tab === key}
              onClick={() => navigate(key)}
            >
              {labels[key]} · {draft[key].length}
            </button>
          ))}
        </div>
        <div className="actions">
          {tab === "courses" && (
            <button
              id="roster"
              disabled={!rows.length}
              onClick={() => toggle(!tools)}
            >
              <Users />
              Sinh viên · F4
            </button>
          )}
          {tab === "slots" && (
            <button onClick={() => toggle(!tools)}>
              <CalendarDays />
              Tạo nhiều ca
            </button>
          )}
          <button id="btn-add-row" onClick={add} disabled={busy}>
            <Plus />
            Thêm dòng
          </button>
        </div>
      </div>
      <div className="between tools">
        <input
          type="search"
          placeholder="Tìm trong bảng…"
          aria-label="Tìm trong bảng"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(0);
          }}
        />
        {tab === "rooms" && (
          <label>
            Giám thị / phòng{" "}
            <input
              disabled={busy}
              className="short"
              type="number"
              min={1}
              value={draft.invigilatorsPerRoom}
              onChange={(e) => edit({ invigilatorsPerRoom: +e.target.value })}
            />
          </label>
        )}
        <span>
          {tab === "slots"
            ? "dd/mm/yyyy · Từ 2 đến 6 ca mỗi ngày"
            : "Để trống để dùng mọi ca. Ngăn cách các mã bằng dấu phẩy."}
        </span>
      </div>
      <fieldset disabled={busy}>
        {tools && tab === "slots" && <Planner close={() => toggle(false)} />}
        {tools && course && tab === "courses" && (
          <div className="inset">
            <h3>
              Danh sách sinh viên · {course.name || "Dòng " + (index + 1)}
            </h3>
            <textarea
              rows={3}
              aria-label="Mã sinh viên"
              value={course.studentIds}
              onChange={(e) => replace(index, { studentIds: e.target.value })}
            />
            <button
              onClick={() =>
                replace(index, {
                  enrolled: String(splitCodes(course.studentIds).length),
                })
              }
            >
              Đặt sĩ số theo {splitCodes(course.studentIds).length} mã
            </button>
          </div>
        )}
        <div className="table-wrap">
          <table className="grid">
            <thead>
              <tr>
                <th>#</th>
                {fields[tab].map(([key, label]) => (
                  <th key={key}>{label}</th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.slice(start, start + 50).map(({ row, i }) => (
                <tr
                  key={i}
                  className={index === i ? "selected" : ""}
                  onFocus={() => update({ row: i })}
                >
                  <td>
                    <button
                      onClick={() => {
                        update({ row: i });
                        if (tab === "courses") toggle(true);
                      }}
                    >
                      {i + 1}
                    </button>
                  </td>
                  {fields[tab].map(([key, label]) => {
                    const value = (row as Record<string, string | boolean>)[
                      key
                    ];
                    const aria = label + " dòng " + (i + 1);
                    return (
                      <td key={key}>
                        {typeof value === "boolean" ? (
                          <input
                            type="checkbox"
                            aria-label={aria}
                            checked={value}
                            onChange={(e) =>
                              replace(i, { [key]: e.target.checked })
                            }
                          />
                        ) : (
                          <input
                            aria-label={aria}
                            className={
                              key === "name" || key === "lecturer" ? "wide" : ""
                            }
                            value={value}
                            onChange={(e) =>
                              replace(i, { [key]: e.target.value })
                            }
                          />
                        )}
                      </td>
                    );
                  })}
                  <td>
                    <button
                      aria-label={"Xóa dòng " + (i + 1)}
                      className="quiet"
                      onClick={() => {
                        edit({ [tab]: rows.filter((_, j) => j !== i) });
                        update({ row: Math.max(0, i - 1) });
                      }}
                    >
                      <Trash2 />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </fieldset>
      {!filtered.length && (
        <div className="empty">
          {filter
            ? "Không tìm thấy dòng phù hợp."
            : "Bảng đang trống. Bấm Thêm dòng để bắt đầu."}
        </div>
      )}
      <div className="between tools">
        <span>{filtered.length} dòng</span>
        {last > 0 && (
          <div className="actions">
            <button disabled={!start} onClick={() => setPage(start / 50 - 1)}>
              Trước
            </button>
            {start / 50 + 1}/{last + 1}
            <button
              disabled={start / 50 === last}
              onClick={() => setPage(start / 50 + 1)}
            >
              Sau
            </button>
          </div>
        )}
        {tab !== "rooms" && (
          <button
            onClick={() => navigate(tab === "courses" ? "slots" : "rooms")}
          >
            {tab === "courses" ? "Kiểm tra ca thi" : "Kiểm tra phòng thi"}
            <ArrowRight />
          </button>
        )}
      </div>
    </article>
  );
}
