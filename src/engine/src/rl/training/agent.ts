import * as tf from "@tensorflow/tfjs";
import { ACTIONS } from "../model/registry";
import { AttentionDqn, tensors, type Observation } from "../model/network";

interface Transition {
  state: Observation;
  action: number;
  reward: number;
  next: Observation;
  done: boolean;
}

export interface Hyperparameters {
  seed: number;
  batchSize: number;
  bufferSize: number;
  discount: number;
  targetInterval: number;
  learningRate: number;
}

// The online network chooses a legal action. Only the target network values it.
export function doubleDqnTarget(
  online: tf.Tensor2D,
  target: tf.Tensor2D,
  mask: tf.Tensor2D,
  rewards: tf.Tensor1D,
  terminal: tf.Tensor1D,
  discount: number,
) {
  return tf.tidy(() => {
    const best = tf
      .where(mask, online, tf.fill(online.shape, -Infinity))
      .argMax(1);
    const future = target.mul(tf.oneHot(best, online.shape[1])).sum(1);
    return tf.where(terminal, rewards, rewards.add(future.mul(discount)));
  });
}

export class Agent {
  readonly online: AttentionDqn;
  readonly target: AttentionDqn;
  private readonly optimizer: tf.Optimizer;
  private readonly memory: Transition[] = [];
  private cursor = 0;
  private seed: number;
  updates = 0;
  constructor(private readonly cfg: Hyperparameters) {
    this.seed = cfg.seed;
    this.online = new AttentionDqn(undefined, cfg.seed);
    this.target = new AttentionDqn(this.online.weights());
    this.optimizer = tf.train.adam(cfg.learningRate);
  }

  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  explore(state: Observation, epsilon: number) {
    if (this.random() >= epsilon) return this.online.action(state);
    const legal = state.mask.flatMap((ok, i) => (ok ? [i] : []));
    return legal[Math.floor(this.random() * legal.length)];
  }

  remember(event: Transition) {
    if (!event.state.mask[event.action]) throw Error("Illegal training action");
    this.memory[this.cursor] = event;
    this.cursor = (this.cursor + 1) % this.cfg.bufferSize;
    const size = this.memory.length;
    if (size < this.cfg.batchSize) return;
    const picked = new Set<number>();
    while (picked.size < this.cfg.batchSize)
      picked.add(Math.floor(this.random() * size));
    const loss = this.update(Array.from(picked, (i) => this.memory[i]));
    if (++this.updates % this.cfg.targetInterval === 0)
      this.target.copyFrom(this.online);
    return loss;
  }

  private update(batch: Transition[]) {
    return tf.tidy(() => {
      const current = tensors(batch.map((t) => t.state));
      const next = tensors(batch.map((t) => t.next));
      const actions = tf.oneHot(
        tf.tensor1d(
          batch.map((t) => t.action),
          "int32",
        ),
        ACTIONS,
      );
      // Compute the bootstrap target outside the gradient tape.
      const expected = doubleDqnTarget(
        this.online.forward(next.x, next.mask),
        this.target.forward(next.x, next.mask),
        next.mask,
        tf.tensor1d(batch.map((t) => t.reward)),
        tf.tensor1d(
          batch.map((t) => t.done),
          "bool",
        ),
        this.cfg.discount,
      );
      const { value, grads } = this.optimizer.computeGradients(() => {
        const q = this.online
          .forward(current.x, current.mask)
          .mul(actions)
          .sum(1);
        return tf.losses.huberLoss(expected, q).mean() as tf.Scalar;
      }, Object.values(this.online.params));
      const loss = value.dataSync()[0];
      const norm = tf
        .addN(Object.values(grads).map((g) => g.square().sum()))
        .sqrt()
        .dataSync()[0];
      if (!Number.isFinite(loss) || !Number.isFinite(norm))
        throw Error("Invalid gradient or loss");
      const scale = Math.min(1, 2 / Math.max(norm, 1e-12));
      this.optimizer.applyGradients(
        Object.entries(grads).map(([name, g]) => ({
          name,
          tensor: g.mul(scale),
        })),
      );
      return loss;
    });
  }

  dispose() {
    this.online.dispose();
    this.target.dispose();
    this.optimizer.dispose();
  }
}
