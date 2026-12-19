import { useSession } from "./useSession";
import { useWindowEvents } from "./useWindowEvents";
import { useRetrySave } from "../features/history/useRetrySave";
import { exportCsv } from "../features/results/exportCsv";
import { useScheduling } from "../features/scheduling/useScheduling";

export function useExam() {
  const init = useSession();
  const scheduling = useScheduling(!!init.data?.rlReady);
  const retry = useRetrySave();
  useWindowEvents(scheduling);
  return { ...scheduling, init, retry, exportCsv };
}
