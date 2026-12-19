import type { Batch, Run } from "../../../../shared/contracts";
import { download } from "../../utils/format";
import { request } from "../../services/http-client";

export const resultsApi = {
  async export({ catalog, config }: Batch, run: Run, byRoom: boolean) {
    const res = await request("export/csv", {
      catalog,
      run,
      byRoom,
      config: config?.weights
        ? { weights: config.weights, roomIds: config.roomIds }
        : undefined,
    });
    download(
      await res.blob(),
      res.headers
        .get("content-disposition")
        ?.match(/filename="([^"]+)"/)?.[1] ?? "Lich-thi.csv",
    );
  },
};
