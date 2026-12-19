import { useQueryClient } from "@tanstack/react-query";
import { api, ApiError, readEvents } from "../../services/api";
import { current, update, valid } from "../../store/exam.store";
import { parseSeeds } from "../../utils/format";
import { MAX_RUNS } from "../../../../shared/contracts";
import { report, action } from "../../store/actions";

export function useScheduling(rlReady: boolean) {
  const client = useQueryClient();
  function cancel() {
    return api.cancel().catch(report);
  }
  function run() {
    return action(async () => {
      const { prepared, config, seeds: raw } = current();
      if (!prepared) throw Error("Cần kiểm tra dữ liệu trước khi chạy.");
      const seeds = parseSeeds(raw);
      if (
        !seeds ||
        !config.algorithms.length ||
        seeds.length * config.algorithms.length > MAX_RUNS
      )
        throw Error(
          "Chọn thuật toán và seed nguyên không trùng, tối đa " +
            MAX_RUNS +
            " lượt.",
        );
      if (
        !Number.isInteger(config.limitMs) ||
        config.limitMs < 100 ||
        config.limitMs > 60000 ||
        config.weights.length !== 4 ||
        config.weights.some(
          (x) => !Number.isFinite(x) || x < 0 || x > 1000000,
        ) ||
        !Number.isInteger(config.maxRlSteps) ||
        config.maxRlSteps < 1 ||
        config.maxRlSteps > 100
      )
        throw Error("Kiểm tra thời gian, trọng số và số bước RL.");
      const options = {
        ...config,
        enableRl: config.enableRl && rlReady,
        seeds,
        roomIds: prepared.rooms.map((r) => r.roomId),
      };
      update({
        progress: {
          type: "progress",
          finished: 0,
          total: seeds.length * config.algorithms.length,
          message: "Đang chuẩn bị…",
        },
        batch: undefined,
        selected: 0,
      });
      try {
        const response = await api.solve(prepared, options);
        if (!response.body) throw Error("Không mở được luồng tiến độ.");
        for await (const event of readEvents(response.body)) {
          if (event.type === "progress") update({ progress: event });
          else if (event.type === "error") throw new ApiError(event);
          else {
            if (event.pendingSave)
              update((s) => ({ pending: [...s.pending, event.pendingSave!] }));
            if (event.saved)
              void client.invalidateQueries({ queryKey: ["history"] });
            const batch = {
              catalog: prepared,
              config: options,
              runs: event.runs,
              status: event.status,
            };
            update({
              batch,
              message:
                event.message +
                (event.saved ? " Đã lưu lịch sử." : " Chưa lưu lịch sử."),
              view: event.runs.some(valid) ? "results" : "review",
              error: event.status === "COMPLETED" ? "" : event.message,
            });
            return;
          }
        }
        throw Error("Luồng bị ngắt. Kiểm tra lịch sử trước khi chạy lại.");
      } finally {
        update({ progress: undefined });
      }
    });
  }
  return { run, cancel };
}
