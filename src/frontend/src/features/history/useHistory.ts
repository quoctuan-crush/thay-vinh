import type { Batch } from "../../../../shared/contracts";
import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { api } from "../../services/api";
import { action, report } from "../../store/actions";
import { update, valid, useDesk } from "../../store/exam.store";

export function useHistory(enabled = true) {
  const client = useQueryClient();
  const busy = useDesk((s) => s.busy);
  const [details, setDetails] = useState<{ id: string; batch: Batch }>();
  const [armed, arm] = useState("");
  const { data, isPending, isFetching, isError, refetch } = useQuery({
    queryKey: ["history"],
    queryFn: api.history,
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  const remove = useMutation({
    mutationFn: api.remove,
    onSuccess: async () => {
      arm("");
      await client.invalidateQueries({ queryKey: ["history"] });
    },
    onError: report,
  });
  const inspect = (id: string) =>
    action(async () => {
      const batch = await api.load(id);
      arm("");
      setDetails({ id, batch });
    });
  const open = (id: string) =>
    action(async () => {
      const batch = await api.load(id);
      if (!batch.runs.some(valid))
        throw Error("Đợt này chưa có lịch hợp lệ để xem.");
      update({
        batch,
        view: "results",
        selected: 0,
        message: "Đang xem lịch đã lưu. Bản nháp được giữ riêng.",
      });
    });
  return {
    data,
    isPending,
    isFetching,
    isError,
    refetch,
    remove,
    open,
    inspect,
    details,
    closeDetails: () => setDetails(undefined),
    armed,
    arm,
    busy: busy || remove.isPending,
  };
}
