import { ACTIONS, FEATURES } from "../model/registry";
import type { Observation } from "../model/network";
import type { Exam } from "../../../../shared/contracts";
import type { Problem } from "../../scheduling/problem";
import { Random } from "../../scheduling/algorithms/random";
import { assess } from "../../scheduling/validation/verify";
import { checkTime } from "../../scheduling/validation/solver-schema";
import { proposals } from "./actions";

export class ScheduleEnv {
  private readonly rng: Random;
  private readonly scale: number;
  readonly choices = new Map<number, { schedule: Exam[]; cost: number }>();
  steps = 0;
  done = false;
  state: Observation;
  constructor(
    private readonly p: Problem,
    public schedule: Exam[],
    public penalty: number,
    private readonly limit: number,
    seed: number,
    private readonly deadline = Infinity,
    private readonly evaluate = (rows: Exam[]) => assess(p, rows),
  ) {
    this.rng = new Random(seed);
    this.scale = Math.max(1, penalty);
    this.state = this.observe();
  }
  private observe(): Observation {
    const features = Array.from({ length: ACTIONS }, () =>
        Array<number>(FEATURES).fill(0),
      ),
      mask = Array<boolean>(ACTIONS).fill(false);
    this.choices.clear();
    this.choices.set(0, { schedule: this.schedule, cost: this.penalty });
    mask[0] = true;
    const score = Math.min(3, this.penalty / this.scale),
      progress = this.steps / this.limit;
    features[0] = [1, 0, 0, 0, score, 0, 0, 0, progress];
    if (!this.done && this.penalty > 0) {
      let index = 0;
      for (const { kind, other, i } of proposals(
        this.p,
        this.schedule,
        this.rng,
        this.deadline,
        ACTIONS - 1,
      )) {
        checkTime(this.deadline);
        index++;
        const cost = this.evaluate(other);
        if (cost === null || !Number.isFinite(cost) || cost < 0) continue;
        const delta = this.schedule[i].rooms.length - other[i].rooms.length;
        features[index] = [
          0,
          Number(kind === "move"),
          Number(kind === "swap"),
          Number(kind === "room"),
          score,
          Math.max(-2, (this.penalty - cost) / this.scale),
          Math.max(-2, Math.min(2, delta)) / 2,
          Number(this.schedule[i].date !== other[i].date),
          progress,
        ];
        mask[index] = true;
        this.choices.set(index, { schedule: other, cost });
      }
    }
    return { features, mask };
  }
  step(action: number) {
    const next = this.choices.get(action);
    if (this.done || !next) throw Error("Hành động không hợp lệ.");
    const reward = (this.penalty - next.cost) / this.scale;
    this.schedule = next.schedule;
    this.penalty = next.cost;
    this.steps++;
    this.done = action === 0 || this.penalty === 0 || this.steps >= this.limit;
    this.state = this.observe();
    return {
      state: this.state,
      reward,
      done: this.done,
      penalty: this.penalty,
    };
  }
}
