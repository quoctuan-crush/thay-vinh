import type { Catalog, Config } from "../../../../shared/contracts";
import { request } from "../../services/http-client";

export const schedulingApi = {
  solve: (catalog: Catalog, config: Config) =>
    request("solve/stream", { catalog, config }),
  cancel: () => request("solve/cancel", {}),
};
