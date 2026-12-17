import { readFileSync } from "node:fs";
import type { Observation } from "../network";
import { Random } from "../../../solver/src/algorithms/random";
import { prepare } from "../../../solver/src/problem";
import { ScheduleEnv } from "../../../solver/src/rl_env/environment";
import { assess } from "../../../solver/src/validation/verify";
import { scenario, splits } from "./dataset";
import { record } from "../registry";
import type { Hyperparameters } from "./agent";

interface Settings extends Hyperparameters {
  episodes: number;
  valEvery: number;
  steps: number;
  variants: number[];
  validation: number[];
}
function integer(v: unknown): v is number {
  return typeof v === "number" && Number.isSafeInteger(v) && v > 0;
}
function ids(v: unknown): v is number[] {
  return Array.isArray(v) && v.length > 0 && v.every(integer);
}
function settings(v: unknown): v is Settings {
  return (
    record(v) &&
    integer(v.seed) &&
    integer(v.episodes) &&
    integer(v.batchSize) &&
    integer(v.bufferSize) &&
    v.batchSize <= v.bufferSize &&
    integer(v.valEvery) &&
    integer(v.targetInterval) &&
    integer(v.steps) &&
    v.steps <= 100 &&
    typeof v.discount === "number" &&
    v.discount >= 0 &&
    v.discount <= 1 &&
    typeof v.learningRate === "number" &&
    Number.isFinite(v.learningRate) &&
    v.learningRate > 0 &&
    ids(v.variants) &&
    ids(v.validation)
  );
}

type Command =
  | number
  | { split: "TRAIN"; episode: number }
  | { split: "VAL"; source: number; variant: number };
type Advance = (request: Command) => Promise<{
  state: Observation;
  reward: number;
  penalty: number;
  done: boolean;
}>;
export async function withEnvironment(
  run: (cfg: Settings, step: Advance) => Promise<void>,
) {
  const { cfg, groups } = configuration();
  const rng = new Random(cfg.seed);
  let env: ScheduleEnv | undefined;
  const advance: Advance = async (request) => {
    if (typeof request === "number") {
      if (!env) throw Error("Expected reset before action");
      return env.step(request);
    }
    if (request.split === "VAL" && !groups.VAL.includes(request.source))
      throw Error("Unknown validation source");
    const train = request.split === "TRAIN";
    const id = train ? rng.pick(groups.TRAIN) : request.source;
    const variant = train ? rng.below(10000) : request.variant;
    const { snapshot, initial } = scenario(id, variant);
    const p = prepare(snapshot),
      baseline = assess(p, initial);
    if (baseline === null) throw Error("Invalid baseline");
    env = new ScheduleEnv(
      p,
      initial,
      baseline,
      cfg.steps,
      train ? cfg.seed + request.episode : variant,
    );
    return { state: env.state, reward: 0, penalty: baseline, done: false };
  };
  await run(cfg, advance);
}
export function configuration() {
  const groups = splits();
  const raw: unknown = JSON.parse(readFileSync("config/training.json", "utf8"));
  const cfg = record(raw) ? { ...raw, validation: groups.VAL } : null;
  if (!settings(cfg)) throw Error("Invalid training configuration");
  return { cfg, groups };
}
