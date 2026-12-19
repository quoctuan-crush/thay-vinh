import * as tf from "@tensorflow/tfjs";
import { Agent } from "./agent";
import { withEnvironment } from "./training-environment";
import { publish, type Metrics, type Weights } from "../model/registry";

async function train() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== "--publish")) {
    console.log("npm run rl:train [-- --publish]");
    if (args[0] !== "--help") process.exitCode = 1;
    return;
  }
  const directory = args.includes("--publish")
    ? "config/registry"
    : "scripts/ml/artifacts/registry";
  tf.enableProdMode();
  await tf.setBackend("cpu");
  await tf.ready();
  await withEnvironment(async (cfg, advance) => {
    const agent = new Agent(cfg);
    let best:
      { weights: Weights; episode: number; metrics: Metrics } | undefined;
    async function validate() {
      const metrics: Metrics = { cases: 0, baselineTotal: 0, finalTotal: 0 };
      for (const source of cfg.validation) {
        for (const variant of cfg.variants) {
          let item = await advance({ split: "VAL", source, variant });
          let lowest = item.penalty;
          metrics.baselineTotal += lowest;
          while (!item.done) {
            item = await advance(agent.online.action(item.state));
            lowest = Math.min(lowest, item.penalty);
          }
          metrics.cases++;
          metrics.finalTotal += lowest;
        }
      }
      return metrics;
    }
    try {
      for (let episode = 1; episode <= cfg.episodes; episode++) {
        let item = await advance({ split: "TRAIN", episode });
        const epsilon = Math.max(0.1, 1 - (1.15 * episode) / cfg.episodes);
        while (!item.done) {
          const state = item.state;
          const action = agent.explore(state, epsilon);
          item = await advance(action);
          agent.remember({
            state,
            action,
            reward: item.reward,
            next: item.state,
            done: item.done,
          });
        }
        if (episode % cfg.valEvery === 0 || episode === cfg.episodes) {
          const metrics = await validate();
          console.log({ episode, updates: agent.updates, metrics });
          if (
            agent.updates &&
            metrics.finalTotal < metrics.baselineTotal &&
            (!best || metrics.finalTotal < best.metrics.finalTotal)
          ) {
            best = { weights: agent.online.weights(), episode, metrics };
          }
        }
      }
      if (!best) throw Error("No improvement on VAL. Registry unchanged.");
      console.log(
        directory,
        publish(directory, best.weights, cfg.seed, best.episode, best.metrics),
      );
    } finally {
      agent.dispose();
    }
  });
}
train().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
