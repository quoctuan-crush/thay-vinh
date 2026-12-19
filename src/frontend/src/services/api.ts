export { ApiError } from "./http-client";

export { readEvents } from "./stream";
import { sessionApi } from "../app/session.api";
import { catalogApi } from "../features/catalog/catalog.api";
import { schedulingApi } from "../features/scheduling/scheduling.api";
import { historyApi } from "../features/history/history.api";
import { resultsApi } from "../features/results/results.api";

export const api = {
  ...sessionApi,
  ...catalogApi,
  ...schedulingApi,
  ...historyApi,
  ...resultsApi,
};
