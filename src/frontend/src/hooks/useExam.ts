import { useEffect, useEffectEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, readEvents } from "../services/api";
import { prepare, InputIssue } from "../services/catalog";
import { current, edit, update, go, valid } from "../entities/store";
import { parseSeeds } from "../entities/format";
import { editors, type View } from "../types/catalog";
import { MAX_RUNS } from "../../../shared/contracts";
export function report(err: unknown) {
  const problem = err instanceof ApiError ? err.detail : undefined;
  const message =
    (problem?.line ? "Dòng " + problem.line + " · " : "") +
    (err instanceof Error ? err.message : "Không thể xử lý thao tác.");
  if (err instanceof InputIssue)
    update({ view: err.view, row: err.row, error: message });
  else if (problem?.source === "grid")
    update({ view: "courses", row: (problem.line ?? 1) - 1, error: message });
  else update({ error: message });
}
export async function action(fn: () => Promise<void>) {
  if (current().busy || current().progress) return;
  update({ busy: true, error: "" });
  try {
    await fn();
  } catch (err) {
    report(err);
  } finally {
    update({ busy: false });
  }
}
export function sample() {
  return action(async () => {
    const draft = await api.sample();
    edit(draft);
    update({
      view: "courses",
      uploads: Array(4).fill(null),
      row: 0,
      message: "Đã nạp 6 môn, 4 ca và 3 phòng mẫu.",
    });
  });
}
export function review() {
  return action(async () => {
    const prepared = await prepare(current().draft);
    update({
      prepared,
      view: "review",
      message: "Dữ liệu đã qua kiểm tra. Chọn thuật toán để bắt đầu.",
    });
  });
}
export function navigate(view: View) {
  if (view === "review" && !current().prepared) void review();
  else go(view);
}
export function useExam() {
  const client = useQueryClient();
  const init = useQuery({
    queryKey: ["init"],
    queryFn: api.init,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: 1,
  });
  function cancel() {
    return api.cancel().catch(report);
  }
  function exportCsv(byRoom: boolean) {
    return action(async () => {
      const { batch, selected } = current();
      const run = batch?.runs.filter(valid)[selected];
      if (!batch || !run) throw Error("Chưa có lịch hợp lệ để xuất.");
      await api.export(batch, run, byRoom);
    });
  }
  const shortcut = useEffectEvent((e: KeyboardEvent) => {
    if (
      document.querySelector("dialog[open]") ||
      e.defaultPrevented ||
      e.isComposing ||
      e.repeat
    )
      return;
    const { view, progress, busy } = current();
    if (e.key === "Escape" && progress) {
      void cancel();
      return;
    }
    if (busy) return;
    if (e.key === "F1") {
      e.preventDefault();
      go("help");
    } else if (e.ctrlKey || e.metaKey) {
      const key = e.key.toLowerCase();
      if (key === "enter") {
        e.preventDefault();
        if (editors.some((x) => x === view)) void review();
        else if (view === "review") void run();
        else if (view === "results") void exportCsv(true);
      } else if (key === "h" || key === "o") {
        e.preventDefault();
        go(key === "h" ? "history" : "sources");
      }
    }
  });
  useEffect(() => {
    const timer = setInterval(
      () => void api.heartbeat().catch(() => undefined),
      5000,
    );
    function before(e: BeforeUnloadEvent) {
      if (current().progress || current().pending.length) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    const close = () => api.closeWindow();
    const keys = (e: KeyboardEvent) => shortcut(e);
    window.addEventListener("beforeunload", before);
    window.addEventListener("pagehide", close);
    window.addEventListener("keydown", keys);
    return () => {
      clearInterval(timer);
      window.removeEventListener("beforeunload", before);
      window.removeEventListener("pagehide", close);
      window.removeEventListener("keydown", keys);
    };
  }, []);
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
          "Chọn thuật toán và seed nguyên không trùng, tối đa 240 lượt.",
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
        enableRl: config.enableRl && !!init.data?.rlReady,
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
  function retry() {
    return action(async () => {
      try {
        while (current().pending.length) {
          await api.retry(current().pending[0]);
          update((s) => ({ pending: s.pending.slice(1) }));
        }
        update({ message: "Đã lưu các đợt đang chờ." });
      } finally {
        // A previous retry may have succeeded even if a later one failed.
        await Promise.all([
          client.invalidateQueries({ queryKey: ["history"] }),
          client.invalidateQueries({ queryKey: ["init"] }),
        ]);
      }
    });
  }
  return { init, run, retry, cancel, exportCsv };
}
