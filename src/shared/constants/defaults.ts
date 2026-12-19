import type { Config } from "../contracts/scheduling.types";

export const DEFAULT_CONFIG: Config = {
  algorithms: ["DSATUR", "WP"],
  seeds: [17, 31],
  limitMs: 20000,
  enableRl: false,
  maxRlSteps: 40,
  weights: [3, 1, 5, 2],
};
