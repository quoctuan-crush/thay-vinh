"""Final comparison of a fixed release on held-out synthetic sources."""
from collections import Counter
import json
from pathlib import Path
from random import Random
from statistics import mean
import sys
from time import monotonic

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / p) for p in ("packages/exam-core/src", "packages/rl-policy/src", "ml")]
from exam_core import assess, components, solve
from exam_core.rl_env import ScheduleEnv
from rl_policy import model_status, optimize
from dataset import BASE, case, config, read_splits


def trial(method, snapshot, initial, baseline, seed, steps, limit):
    started = monotonic()
    deadline = started + limit / 1000
    evaluate = lambda schedule: assess(snapshot, schedule)
    if method in ("SA", "GA", "TABU"):
        result = solve(snapshot, algorithm=method, seed=seed, limit_ms=limit)
        schedule = result.get("schedule")
    elif method == "RL":
        result = optimize(snapshot, initial, baseline, steps, deadline, evaluate=evaluate, seed=seed)
        schedule = result["schedule"]
    else:
        schedule = initial
        if method != "S0":
            env = ScheduleEnv(snapshot, initial, baseline, steps, evaluate, deadline)
            rng = Random(seed)
            try:
                env.reset(seed=seed)
                best = baseline
                for _ in range(steps):
                    if method == "random":
                        action = rng.choice(list(env.choices))
                    else:
                        action = min(env.choices, key=lambda a: env.choices[a][2])
                    _, _, done, truncated, _ = env.step(action)
                    if env.penalty < best:
                        best, schedule = env.penalty, env.state
                    if done or truncated:
                        break
            except TimeoutError:
                schedule = initial
    elapsed = 1000 * (monotonic() - started)
    if schedule is None:
        return dict(found=False, invalid=False, ms=elapsed)
    final = evaluate(schedule)
    if final is None:
        return dict(found=False, invalid=True, ms=elapsed)
    if method == "RL" and final > baseline:
        raise AssertionError("RL phải bảo toàn hoặc giảm điểm phạt của lịch gốc.")
    return dict(found=True, invalid=False, ms=elapsed, penalty=final,
                kept=schedule == initial, parts=components(snapshot, schedule))


def summarize(rows):
    valid = [r for r in rows if r["found"]]
    out = dict(feasible=len(valid), violations=sum(r["invalid"] for r in rows),
               meanMs=round(mean(r["ms"] for r in rows), 3))
    if valid:
        counts = Counter()
        for r in valid:
            counts.update(r["parts"])
        out.update(totalPenalty=sum(r["penalty"] for r in valid), components=dict(counts),
                   kept=sum(r["kept"] for r in valid))
    return out


def run():
    cfg, splits = config(), read_splits()
    status = model_status()
    if not status["ready"]:
        raise RuntimeError("Cần phiên bản đã duyệt trước khi đánh giá.")
    limit = 1000
    trials = {k: [] for k in ("S0", "random", "greedy", "RL", "SA", "GA", "TABU")}
    for sid in splits["TEST"]:
        for seed in cfg["variants"]:
            snapshot, initial = case(sid, seed)
            baseline = assess(snapshot, initial)
            if baseline is None:
                raise ValueError("Lịch gốc không hợp lệ.")
            for key, rows in trials.items():
                rows.append(trial(key, snapshot, initial, baseline, seed, cfg["steps"], limit))
    report = dict(source=splits["source"], split="TEST", sourceIds=splits["TEST"],
                  seeds=cfg["variants"], cases=len(trials["RL"]), version=status["version"],
                  maxMs=limit, rlSteps=cfg["steps"],
                  methods={k: summarize(rows) for k, rows in trials.items()})
    print(json.dumps(report, indent=2))
    target = BASE / "artifacts"
    target.mkdir(exist_ok=True)
    (target / "test-report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


if __name__ == "__main__":
    run()
