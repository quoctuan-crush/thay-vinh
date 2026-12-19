import { useEffect, useEffectEvent } from "react";
import { api } from "../services/api";
import { current, go } from "../store/exam.store";
import { editors } from "./navigation";
import { review } from "./navigate";
import { exportCsv } from "../features/results/exportCsv";
import { type useScheduling } from "../features/scheduling/useScheduling";

export function useWindowEvents({
  cancel,
  run,
}: ReturnType<typeof useScheduling>) {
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
}
