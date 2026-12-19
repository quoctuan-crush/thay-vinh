import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
  copyFileSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { scenario, splits } from "../../../src/rl/training/dataset";
import { loadRegistry } from "../../../src/rl/model/registry";
import { prepare } from "../../../src/scheduling/problem";
import { ScheduleEnv } from "../../../src/rl/environment/environment";
import {
  loadPolicy,
  optimize,
  type Policy,
} from "../../../src/rl/inference/optimize";
import { assess } from "../../../src/scheduling/validation/verify";
import type { Run } from "../../../../shared/contracts";

const { snapshot, initial } = scenario(11, 17),
  p = prepare(snapshot),
  original = structuredClone(initial),
  cost = assess(p, initial)!;
const base: Run = {
  algorithm: "WP",
  seed: 17,
  status: "SUCCEEDED",
  baselinePenalty: cost,
  finalPenalty: cost,
  schedule: initial,
  optimization: "BASELINE_KEPT",
};
const policy: Policy = {
  ready: true,
  version: "test",
  action: () => 0,
  dispose: () => {},
};
test("uses a masked action and independently verifies a strict improvement", async () => {
  const model = await loadPolicy();
  if (!model.ready) throw Error(model.reason);
  try {
    const env = new ScheduleEnv(p, initial, cost, 4, 17);
    expect(env.state.mask[model.action(env.state)]).toBe(true);
    const r = optimize(p, base, model, 4, Infinity);
    expect(r.optimization).toBe("RL_APPLIED");
    expect(r.finalPenalty).toBeLessThan(cost);
    expect(assess(p, r.schedule!)).toBe(r.finalPenalty);
    expect(initial).toEqual(original);
  } finally {
    model.dispose();
  }
});
test.each([null, NaN, cost])(
  "invalid or equal actions cannot displace the baseline (%s)",
  (value) => {
    const env = new ScheduleEnv(p, initial, cost, 4, 7, Infinity, () => value);
    expect(env.state.mask[0]).toBe(true);
    if (value !== cost) {
      expect(env.choices.size).toBe(1);
      expect(() => env.step(1)).toThrow();
    }
    expect(env.step(0)).toMatchObject({ reward: 0, done: true });
    expect(() => env.step(0)).toThrow();
    expect(optimize(p, base, policy, 4, Infinity).schedule).toEqual(original);
  },
);
test("deadline, inference and unavailable models keep the verified baseline", () => {
  const broken = {
    ...policy,
    action: () => {
      throw Error("inference");
    },
  };
  expect(optimize(p, base, broken, 4, Infinity)).toMatchObject({
    schedule: original,
    reason: "RL_INFERENCE_FAILED",
  });
  expect(optimize(p, base, policy, 4, -1).reason).toBe("RL_TIMEOUT");
  expect(
    optimize(p, base, { ready: false, reason: "MODEL_NOT_READY" }, 4, Infinity),
  ).toMatchObject({ schedule: original, reason: "MODEL_NOT_READY" });
});
test("rejects corrupt weights, incompatible action schema and split overlap", () => {
  const dir = mkdtempSync(join(tmpdir(), "examdesk-registry-"));
  try {
    expect(loadRegistry(dir).ready).toBe(false);
    const file = "model-manifest.json",
      manifest = JSON.parse(
        readFileSync(join("config/registry", file), "utf8"),
      ) as { version: string; actionVersion: number };
    const name = manifest.version + ".json";
    writeFileSync(join(dir, file), JSON.stringify(manifest));
    writeFileSync(join(dir, name), "{}");
    expect(loadRegistry(dir).reason).toBe("MODEL_INVALID");
    copyFileSync(join("config/registry", name), join(dir, name));
    manifest.actionVersion++;
    writeFileSync(join(dir, file), JSON.stringify(manifest));
    expect(loadRegistry(dir).reason).toBe("MODEL_INVALID");
    const path = join(dir, "split.json");
    writeFileSync(
      path,
      JSON.stringify({
        source: "synthetic-v1",
        TRAIN: [1],
        VAL: [2],
        TEST: [1],
      }),
    );
    expect(() => splits(path)).toThrow();
    expect(splits().TEST).toHaveLength(3);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
