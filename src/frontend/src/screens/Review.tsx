import { useState } from "react";
import { SlidersHorizontal, ArrowLeft } from "lucide-react";
import { algorithms } from "../types/catalog";
import { update, useDesk, go } from "../entities/store";
import { parseSeeds } from "../entities/format";
import type { Config } from "../../../shared/contracts";

export function Review({
  ready,
  version,
}: {
  ready: boolean;
  version?: string;
}) {
  const { prepared, config, seeds, progress, busy, batch } = useDesk();
  const [advanced, setAdvanced] = useState(false);
  const count = config.algorithms.length * (parseSeeds(seeds)?.length ?? 0);
  function patch(changes: Partial<Config>) {
    update({ config: { ...config, ...changes } });
  }
  if (!prepared) return null;
  return (
    <>
      {progress && (
        <article role="status">
          <div className="between">
            <b>{progress.message}</b>
            <b>
              {progress.finished}/{progress.total}
            </b>
          </div>
          <progress max={progress.total} value={progress.finished} />
        </article>
      )}
      <div className="columns">
        <article>
          <div className="between">
            <h2>Thuật toán xếp lịch</h2>
            <b className="chip">{config.algorithms.length} đã chọn</b>
          </div>
          <fieldset disabled={busy}>
            {algorithms.map(([key, desc]) => (
              <label className="algorithm" key={key}>
                <input
                  type="checkbox"
                  checked={config.algorithms.includes(key)}
                  onChange={(e) =>
                    patch({
                      algorithms: e.target.checked
                        ? [...config.algorithms, key]
                        : config.algorithms.filter((k) => k !== key),
                    })
                  }
                />
                <b>{key}</b>
                {desc}
              </label>
            ))}
          </fieldset>
        </article>
        <article>
          <h2>Dữ liệu đã kiểm tra</h2>
          <div className="numbers">
            {[
              [prepared.courses.length, "môn"],
              [prepared.slots.length, "ca"],
              [prepared.rooms.length, "phòng"],
            ].map(([n, t]) => (
              <div key={t}>
                <b>{n}</b>
                {t}
              </div>
            ))}
          </div>
          <p>
            {prepared.courses.reduce((n, c) => n + c.enrolled, 0)} lượt dự thi ·{" "}
            {prepared.invigilatorsPerRoom} giám thị mỗi phòng
          </p>
          <div className="inset">
            <h3>{count} lượt chạy</h3>
            {config.algorithms.length} thuật toán ×{" "}
            {parseSeeds(seeds)?.length ?? 0} seed
            <p>
              Ưu tiên lịch hợp lệ dùng ít ca nhất, sau đó xét điểm phạt và thời
              gian.
            </p>
          </div>
          <div className="between">
            <button disabled={busy} onClick={() => go("courses")}>
              <ArrowLeft />
              Sửa dữ liệu
            </button>
            <button
              id="rev-toggle-adv"
              aria-expanded={advanced}
              onClick={() => setAdvanced(!advanced)}
            >
              <SlidersHorizontal />
              Nâng cao
            </button>
          </div>
          {advanced && (
            <fieldset className="advanced" disabled={busy}>
              <label className="check">
                <input
                  type="checkbox"
                  id="adv-rl"
                  disabled={!ready}
                  checked={ready && config.enableRl}
                  onChange={(e) => patch({ enableRl: e.target.checked })}
                />
                Tối ưu bằng Deep RL
              </label>
              <small>
                {ready
                  ? "Double DQN · " + version
                  : "Chưa nạp được mô hình. Bộ giải vẫn hoạt động."}
              </small>
              <div className="fields">
                <label>
                  Seed
                  <input
                    id="adv-seeds"
                    value={seeds}
                    onChange={(e) => update({ seeds: e.target.value })}
                  />
                </label>
                <label>
                  Giây / lượt
                  <input
                    type="number"
                    id="adv-limit"
                    min={1}
                    max={60}
                    value={config.limitMs / 1000}
                    onChange={(e) =>
                      patch({
                        limitMs: Math.round(1000 * Number(e.target.value)),
                      })
                    }
                  />
                </label>
                <label>
                  Bước RL
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={config.maxRlSteps}
                    onChange={(e) => patch({ maxRlSteps: +e.target.value })}
                  />
                </label>
              </div>
              <h3>Trọng số điểm phạt</h3>
              <div className="fields">
                {[
                  "Liền ca",
                  "Cùng ngày, cách ca",
                  "Thêm phòng",
                  "Thêm tòa",
                ].map((title, i) => (
                  <label key={title}>
                    {title}
                    <input
                      type="number"
                      min={0}
                      value={config.weights[i]}
                      onChange={(e) =>
                        patch({
                          weights: config.weights.map((w, j) =>
                            i === j ? +e.target.value : w,
                          ),
                        })
                      }
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {batch?.status === "FAILED" && (
            <button onClick={() => go("compare")}>Xem lý do từng lượt</button>
          )}
        </article>
      </div>
    </>
  );
}
