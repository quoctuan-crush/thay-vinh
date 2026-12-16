import { useState } from "react";
import { ChartNoAxesColumn, Check, ArrowLeft } from "lucide-react";
import type { Batch, Run } from "../../../shared/contracts";
import { dmy, plain } from "../entities/format";
import { update, valid, go } from "../entities/store";
export function Results({ batch, run }: { batch: Batch; run: Run }) {
  const [filter, set] = useState({
    query: "",
    slotId: "",
    courseId: "",
    roomId: "",
  });
  const { courses, slots, rooms } = batch.catalog;
  const names = new Map(courses.map((c) => [c.courseId, c]));
  const dates = new Map(slots.map((s) => [s.slotId, s]));
  const runs = batch.runs.filter(valid);
  const schedule = run.schedule ?? [];
  const rows = schedule
    .filter((e) => {
      const c = names.get(e.courseId);
      return (
        (!filter.slotId || filter.slotId === e.slotId) &&
        (!filter.courseId || filter.courseId === e.courseId) &&
        (!filter.roomId || e.rooms.some((r) => r.roomId === filter.roomId)) &&
        plain(
          [
            e.courseId,
            c?.name,
            c?.lecturer,
            e.slotId,
            ...e.rooms.map((r) => r.roomId),
          ].join(" "),
        ).includes(plain(filter.query).trim())
      );
    })
    .sort(
      (a, b) =>
        (a.date + dates.get(a.slotId)?.time).localeCompare(
          b.date + dates.get(b.slotId)?.time,
        ) || a.courseId.localeCompare(b.courseId),
    );
  const options = (
    key: "slotId" | "courseId" | "roomId",
    label: string,
    values: string[],
  ) => (
    <select
      aria-label={label}
      value={filter[key]}
      onChange={(e) => set({ ...filter, [key]: e.target.value })}
    >
      <option value="">
        Tất cả {label} ({values.length})
      </option>
      {values.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
  const places = rows.flatMap((e) => e.rooms);
  return (
    <article>
      <div className="between">
        <h2>Lịch thi theo ca</h2>
        <div className="actions">
          <button onClick={() => go("compare")}>
            <ChartNoAxesColumn />
            So sánh {batch.runs.length} lượt
          </button>
          <select
            aria-label="Phương án"
            value={runs.indexOf(run)}
            onChange={(e) => update({ selected: +e.target.value })}
          >
            {runs.map((r, i) => (
              <option key={i} value={i}>
                #{i + 1} · {r.slotsUsed} ca · Điểm {r.finalPenalty} ·{" "}
                {r.algorithm} #{r.seed}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="filters">
        <input
          type="search"
          aria-label="Tìm lịch"
          placeholder="Tìm môn, giảng viên, phòng…"
          value={filter.query}
          onChange={(e) => set({ ...filter, query: e.target.value })}
        />
        {options(
          "slotId",
          "ca",
          slots.map((s) => s.slotId),
        )}
        {options(
          "courseId",
          "môn",
          courses.map((c) => c.courseId),
        )}
        {options(
          "roomId",
          "phòng",
          rooms.map((r) => r.roomId),
        )}
        <button
          onClick={() =>
            set({ query: "", slotId: "", courseId: "", roomId: "" })
          }
        >
          Bỏ lọc
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {[
                "Ngày và ca thi",
                "Môn thi",
                "Phòng thi · đã xếp / sức chứa",
                "Sĩ số",
                "Giảng viên",
                "Thời lượng",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((e, i) => {
              const c = names.get(e.courseId);
              return (
                <tr key={e.courseId}>
                  <td>
                    <b>
                      {rows[i - 1]?.slotId !== e.slotId &&
                        [dmy(e.date), dates.get(e.slotId)?.time, e.slotId].join(
                          " · ",
                        )}
                    </b>
                  </td>
                  <td>
                    <b>{e.courseId}</b> · {c?.name}{" "}
                    {c?.requireLab && <small className="chip">Phòng máy</small>}
                  </td>
                  <td>
                    {e.rooms
                      .map(
                        (r) =>
                          r.roomId +
                          " (" +
                          r.allocated +
                          "/" +
                          r.capacity +
                          ")",
                      )
                      .join(", ")}
                  </td>
                  <td>{e.enrolled}</td>
                  <td>{c?.lecturer || "—"}</td>
                  <td>
                    {c?.durationMinutes ? c.durationMinutes + " phút" : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="empty">Không có môn phù hợp bộ lọc.</p>}
      <div className="numbers">
        <div>
          <b>
            {rows.length}/{schedule.length}
          </b>
          môn hiển thị
        </div>
        <div>
          <b>{new Set(rows.map((e) => e.slotId)).size}</b>ca thi
        </div>
        <div>
          <b>{places.reduce((s, r) => s + r.allocated, 0)}</b>chỗ đã xếp
        </div>
        <div>
          <b>{new Set(places.map((r) => r.roomId)).size}</b>phòng
        </div>
      </div>
      <small>
        CSV xuất toàn bộ phương án đang chọn, gồm cả những dòng đã lọc.
      </small>
    </article>
  );
}
export function Compare({ batch }: { batch: Batch }) {
  const runs = batch.runs.filter(valid);
  return (
    <article>
      <div className="between">
        <h2>
          {runs.length}/{batch.runs.length} lượt có lịch hợp lệ
        </h2>
        <button onClick={() => go(runs.length ? "results" : "review")}>
          <ArrowLeft />
          Quay lại
        </button>
      </div>
      <p>
        Điểm phạt càng thấp càng tốt khi hai lịch dùng cùng số ca. RL chỉ thay
        lịch gốc sau khi kiểm định.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {[
                "Thuật toán",
                "Seed",
                "Số ca",
                "Điểm gốc",
                "Điểm cuối",
                "Thời gian",
                "Kết quả",
                "",
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {batch.runs.map((r, i) => (
              <tr key={i}>
                <td>
                  <b>{r.algorithm}</b>
                </td>
                <td>{r.seed}</td>
                <td>{r.slotsUsed ?? "—"}</td>
                <td>{r.baselinePenalty ?? "—"}</td>
                <td>{r.finalPenalty ?? "—"}</td>
                <td>{r.elapsedMs ?? 0} ms</td>
                <td>
                  {valid(r)
                    ? r.optimization === "RL_APPLIED"
                      ? "RL cải thiện"
                      : "Lịch gốc"
                    : (r.reason ?? r.status)}
                </td>
                <td>
                  {valid(r) && (
                    <button
                      onClick={() =>
                        update({ view: "results", selected: runs.indexOf(r) })
                      }
                    >
                      <Check />
                      Chọn
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
