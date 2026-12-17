import { createHash, randomUUID } from "node:crypto";
import {
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

export const ACTIONS = 25;
export const FEATURES = 9;
const WIDTH = 12;
export const dimensions = {
  encoder: [WIDTH, FEATURES],
  attention: [1, WIDTH],
  head: [WIDTH, WIDTH * 2],
  value: [1, WIDTH],
} as const;
export const layers = Object.keys(dimensions) as (keyof typeof dimensions)[];
const schema = {
  architecture: "MaskableAttentionDQN/1",
  observationVersion: 1,
  actionVersion: 1,
};
export type Weights = Record<string, number[][] | number[]>;
export interface Metrics {
  cases: number;
  baselineTotal: number;
  finalTotal: number;
}

export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function vector(row: unknown, count: number): row is number[] {
  return (
    Array.isArray(row) &&
    row.length === count &&
    row.every(
      (x: unknown) =>
        typeof x === "number" && Number.isFinite(x) && Math.abs(x) <= 1e4,
    )
  );
}

export function matrix(
  value: unknown,
  rows: number,
  cols: number,
): value is number[][] {
  return (
    Array.isArray(value) &&
    value.length === rows &&
    value.every((row: unknown) => vector(row, cols))
  );
}

export function validateWeights(input: unknown): Weights {
  if (!record(input)) throw Error("Missing weights");
  const weights: Weights = {};
  for (const name of layers) {
    const [rows, cols] = dimensions[name];
    const weight = input[name + ".weight"],
      bias = input[name + ".bias"];
    if (!matrix(weight, rows, cols) || !vector(bias, rows))
      throw Error("Invalid layer: " + name);
    weights[name + ".weight"] = weight;
    weights[name + ".bias"] = bias;
  }
  return weights;
}

function read(path: string, max: number) {
  const stat = statSync(path);
  if (!stat.isFile() || stat.size > max) throw Error("Invalid model file");
  const bytes = readFileSync(path);
  if (bytes.length > max) throw Error("Oversized model file");
  return bytes;
}
const digest = (bytes: Buffer) =>
  createHash("sha256").update(bytes).digest("hex");

export function loadRegistry(
  directory = process.env.RL_MODEL_DIR || "config/registry",
) {
  try {
    const manifest: unknown = JSON.parse(
      read(join(directory, "model-manifest.json"), 16384).toString("utf8"),
    );
    if (
      !record(manifest) ||
      manifest.approved !== true ||
      Object.entries(schema).some(([key, value]) => manifest[key] !== value) ||
      typeof manifest.sha256 !== "string" ||
      !/^[a-f0-9]{64}$/.test(manifest.sha256)
    )
      throw Error("Invalid manifest");
    const version = "dqn-" + manifest.sha256.slice(0, 12);
    if (manifest.version !== version) throw Error("Invalid version");
    const raw = read(join(directory, version + ".json"), 131072);
    if (digest(raw) !== manifest.sha256) throw Error("Checksum mismatch");
    const weights = validateWeights(JSON.parse(raw.toString("utf8")));
    return { ready: true, version, reason: "READY", weights } as const;
  } catch (e: unknown) {
    const reason =
      record(e) && e.code === "ENOENT" ? "MODEL_NOT_READY" : "MODEL_INVALID";
    return { ready: false, reason } as const;
  }
}

export function publish(
  directory: string,
  weights: Weights,
  seed: number,
  episode: number,
  validation: Metrics,
) {
  if (
    validation.cases < 1 ||
    !(
      validation.finalTotal >= 0 &&
      validation.finalTotal < validation.baselineTotal
    )
  )
    throw Error("No validation improvement");
  const raw = Buffer.from(JSON.stringify(validateWeights(weights)));
  const sha256 = digest(raw),
    version = "dqn-" + sha256.slice(0, 12);
  const manifest = {
    ...schema,
    version,
    sha256,
    approved: true,
    engine: "@tensorflow/tfjs",
    data: "synthetic-v1",
    seed,
    episode,
    validation,
  };
  mkdirSync(directory, { recursive: true });
  // Readers always see a complete version, including during a retrain.
  const tmp = join(directory, randomUUID() + ".tmp");
  writeFileSync(tmp, raw);
  renameSync(tmp, join(directory, version + ".json"));
  writeFileSync(tmp, JSON.stringify(manifest, null, 2) + "\n");
  renameSync(tmp, join(directory, "model-manifest.json"));
  return manifest;
}
