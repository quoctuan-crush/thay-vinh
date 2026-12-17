import * as tf from "@tensorflow/tfjs";
import {
  ACTIONS,
  FEATURES,
  dimensions,
  layers,
  matrix,
  record,
  type Weights,
} from "./registry";

export interface Observation {
  features: number[][];
  mask: boolean[];
}
export function observation(value: unknown): Observation {
  if (
    !record(value) ||
    !matrix(value.features, ACTIONS, FEATURES) ||
    !Array.isArray(value.mask) ||
    value.mask.length !== ACTIONS ||
    value.mask[0] !== true ||
    !value.mask.every((v: unknown) => typeof v === "boolean")
  )
    throw Error("Invalid masked observation");
  return { features: value.features, mask: value.mask };
}

export function tensors(batch: Observation[]) {
  return {
    x: tf.tensor3d(
      batch.map((state) => state.features),
      [batch.length, ACTIONS, FEATURES],
    ),
    mask: tf.tensor2d(
      batch.map((state) => state.mask),
      [batch.length, ACTIONS],
      "bool",
    ),
  };
}

// The registry stores [out, in] matrices. Use the same forward pass for
// inference and training, flattening only the batch and action axes.
export class AttentionDqn {
  readonly params: Record<string, tf.Variable> = {};
  constructor(weights?: Weights, seed = 17) {
    for (const key of layers) {
      const [rows, cols] = dimensions[key],
        bound = 1 / Math.sqrt(cols);
      for (const kind of ["weight", "bias"]) {
        const name = key + "." + kind,
          shape = kind === "weight" ? [rows, cols] : [rows];
        this.params[name] = tf.tidy(() =>
          tf.variable(
            weights
              ? tf.tensor(weights[name], shape, "float32")
              : tf.randomUniform(shape, -bound, bound, "float32", seed++),
          ),
        );
      }
    }
  }
  private linear(x: tf.Tensor, key: keyof typeof dimensions) {
    return x
      .matMul(this.params[key + ".weight"], false, true)
      .add(this.params[key + ".bias"]);
  }
  forward(x: tf.Tensor3D, mask: tf.Tensor2D): tf.Tensor2D {
    return tf.tidy(() => {
      const n = x.shape[0],
        width = dimensions.encoder[0];
      const hidden = this.linear(x.reshape([-1, FEATURES]), "encoder").tanh();
      const logits = this.linear(hidden, "attention").reshape([n, ACTIONS]);
      const attention = tf
        .where(mask, logits, tf.fill([n, ACTIONS], -Infinity))
        .softmax(1);
      const context = hidden
        .reshape([n, ACTIONS, width])
        .mul(attention.expandDims(2))
        .sum(1, true);
      const state = tf.concat(
        [hidden, context.tile([1, ACTIONS, 1]).reshape([-1, width])],
        1,
      );
      const head = this.linear(state, "head").tanh();
      return this.linear(head, "value").reshape([n, ACTIONS]) as tf.Tensor2D;
    });
  }
  scores(state: Observation): number[] {
    return tf.tidy(() => {
      const { x, mask } = tensors([state]);
      const raw = this.forward(x, mask).dataSync();
      if (!raw.every(Number.isFinite)) throw Error("Non-finite Q value");
      return Array.from(raw, (v, i) => (state.mask[i] ? v : -Infinity));
    });
  }
  action(state: Observation) {
    const scores = this.scores(state);
    return scores.indexOf(Math.max(...scores));
  }
  copyFrom(other: AttentionDqn) {
    for (const [name, value] of Object.entries(this.params))
      value.assign(other.params[name]);
  }
  weights(): Weights {
    return Object.fromEntries(
      Object.entries(this.params).map(([key, v]) => [
        key,
        v.arraySync() as number[] | number[][],
      ]),
    );
  }
  dispose() {
    for (const v of Object.values(this.params)) v.dispose();
  }
}
