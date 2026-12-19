import { useQueryClient } from "@tanstack/react-query";
import { api } from "../../services/api";
import { current, update } from "../../store/exam.store";
import { action } from "../../store/actions";

export function useRetrySave() {
  const client = useQueryClient();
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
  return retry;
}
