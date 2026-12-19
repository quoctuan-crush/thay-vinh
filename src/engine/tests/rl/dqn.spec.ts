import * as tf from "@tensorflow/tfjs";
import { readFileSync } from "node:fs";
import { AttentionDqn, observation } from "../../src/rl/model/network";
import { loadRegistry, validateWeights } from "../../src/rl/model/registry";
import { Agent, doubleDqnTarget } from "../../src/rl/training/agent";

// Reference from the original CPU policy for synthetic source 53, seed 17.
const fixture = observation({
  features: [
    [1, 0, 0, 0, 1, 0, 0, 0, 0],
    [0, 1, 0, 0, 1, 0, 0, 1, 0],
    [0, 0, 0, 1, 1, 0.46666666865348816, 0.5, 0, 0],
    [0, 0, 1, 0, 1, -0.2666666805744171, 0, 1, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 1, 0, 1, 0, 0, 1, 0],
    [0, 1, 0, 0, 1, -0.800000011920929, 0, 1, 0],
    [0, 0, 1, 0, 1, -0.5333333611488342, 0, 1, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 1, 0, 1, -0.2666666805744171, 0, 1, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 1, 0, 1, -1.0666667222976685, 0, 1, 0],
    [0, 1, 0, 0, 1, -0.2666666805744171, 0, 1, 0],
    [0, 0, 1, 0, 1, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 1, 0, 1, -0.800000011920929, 0, 1, 0],
    [0, 1, 0, 0, 1, 0, 0, 1, 0],
    [0, 0, 1, 0, 1, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 1, 0, 1, -1.0666667222976685, 0, 1, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 1, 0, 1, 0, 0, 1, 0],
    [0, 1, 0, 0, 1, -0.2666666805744171, 0, 1, 0],
    [0, 0, 1, 0, 1, -0.5333333611488342, 0, 1, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  mask: [
    true,
    true,
    true,
    true,
    false,
    true,
    true,
    true,
    false,
    true,
    false,
    true,
    true,
    true,
    false,
    true,
    true,
    true,
    false,
    true,
    false,
    true,
    true,
    true,
    false,
  ],
});
const expected = [
  0.2011532485485077,
  0.27474847435951233,
  0.6644800901412964,
  0.1466963291168213,
  null,
  0.3446345329284668,
  -0.3138538599014282,
  -0.047044575214385986,
  null,
  0.1466963291168213,
  null,
  -0.39304864406585693,
  0.07010078430175781,
  0.24628733098506927,
  null,
  -0.22878193855285645,
  0.27474847435951233,
  0.24628733098506927,
  null,
  -0.39304864406585693,
  null,
  0.3446345329284668,
  0.07010078430175781,
  -0.047044575214385986,
  null,
];
beforeAll(async () => {
  await tf.setBackend("cpu");
  await tf.ready();
});
test("matches the reference Q values and masks, without retaining tensors", () => {
  const weights = validateWeights(
    JSON.parse(readFileSync("config/registry/dqn-3c820cb57d49.json", "utf8")),
  );
  const before = tf.memory().numTensors;
  const net = new AttentionDqn(weights);
  try {
    const actual = net.scores(fixture);
    expected.forEach((q, i) => {
      if (q === null) expect(actual[i]).toBe(-Infinity);
      else expect(actual[i]).toBeCloseTo(q, 5);
    });
    for (let n = 0; n < 20; n++) expect(net.action(fixture)).toBe(2);
  } finally {
    net.dispose();
  }
  expect(tf.memory().numTensors).toBe(before);
});
test("only STOP survives a fully blocked state and malformed observations are rejected", () => {
  const net = new AttentionDqn();
  try {
    const state = { ...fixture, mask: fixture.mask.map((_, i) => i === 0) };
    expect(net.action(state)).toBe(0);
    expect(() =>
      observation({ ...state, mask: state.mask.map(() => false) }),
    ).toThrow();
    expect(() => observation({ ...state, features: [[NaN]] })).toThrow();
    expect(() =>
      observation({
        ...state,
        features: state.features.map((row) => row.map(() => true)),
      }),
    ).toThrow();
  } finally {
    net.dispose();
  }
});
test("selects with the online network, values with the target, never bootstraps terminal steps", () => {
  tf.tidy(() => {
    const values = doubleDqnTarget(
      tf.tensor2d([
        [1, 4, 5],
        [1, 4, 5],
      ]),
      tf.tensor2d([
        [9, 2, 8],
        [9, 2, 8],
      ]),
      tf.tensor2d(
        [
          [true, true, false],
          [true, true, false],
        ],
        [2, 3],
        "bool",
      ),
      tf.tensor1d([1, 1]),
      tf.tensor1d([false, true], "bool"),
      0.5,
    );
    expect(Array.from(values.dataSync())).toEqual([2, 1]);
  });
});
test("updates online weights and syncs the target only at the configured interval", () => {
  const count = tf.memory().numTensors;
  const agent = new Agent({
    seed: 17,
    batchSize: 2,
    bufferSize: 3,
    discount: 0.92,
    learningRate: 0.003,
    targetInterval: 2,
  });
  try {
    const initial = agent.online.weights();
    const transition = {
      state: fixture,
      action: 2,
      reward: 1,
      done: false,
      next: fixture,
    };
    expect(agent.remember(transition)).toBeUndefined();
    expect(Number.isFinite(agent.remember(transition))).toBe(true);
    expect(agent.online.weights()).not.toEqual(initial);
    expect(agent.target.weights()).toEqual(initial);
    agent.remember({ ...transition, done: true });
    expect(agent.target.weights()).toEqual(agent.online.weights());
    expect(() => agent.remember({ ...transition, action: 4 })).toThrow();
  } finally {
    agent.dispose();
  }
  expect(tf.memory().numTensors).toBe(count);
});
test("rejects missing registry and incompatible layer dimensions", () => {
  expect(loadRegistry("src/engine/tests/rl/nonexistent").ready).toBe(false);
  expect(() => validateWeights({ "encoder.weight": [[1]] })).toThrow();
});
