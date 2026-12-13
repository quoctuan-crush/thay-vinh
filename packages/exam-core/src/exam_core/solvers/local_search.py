import math
import random

from .greedy import construct
from ..rooms.allocate import materialize
from ..validation.validate_schedule import score_if_valid


def improve(p, method, seed):
    rng = random.Random(seed)
    best = construct(p, "DSATUR", seed)
    if not best:
        return None
    score = best_score = score_if_valid(p, best)
    if not score:
        return best
    current = {row["courseId"]: row["slotId"] for row in best}
    keys = list(current)
    tabu = {}
    temperature = max(1, score / len(keys))
    try:
        for step in range(min(160, max(24, 4 * len(keys)))):
            p.check_time()
            accepted = None
            for _ in range(5 if method == "TABU" else 1):
                trial = current.copy()
                c = rng.choice(keys)
                trial[c] = rng.choice(p.domains[c])
                if len(keys) > 1 and rng.random() < 0.35:
                    d = rng.choice(keys)
                    if c != d:
                        trial[c], trial[d] = current[d], current[c]
                changes = [x for x in keys if trial[x] != current[x]]
                if not changes or any(trial[x] not in p.domains[x] or any(trial[y] == trial[x] for y in p.adj[x]) for x in changes):
                    continue
                schedule = materialize(p, trial)
                cost = score_if_valid(p, schedule)
                if cost is None:
                    continue
                if method == "SA" and cost > score and rng.random() > math.exp((score-cost) / temperature):
                    continue
                if method == "TABU" and cost >= best_score and any(tabu.get((x,trial[x]),-1) > step for x in changes):
                    continue
                if not accepted or cost < accepted[0]:
                    accepted = cost, schedule, trial, changes
            if accepted:
                score, schedule, trial, changes = accepted
                for x in changes:
                    tabu[x,current[x]] = step + 5
                current = trial
                if score < best_score:
                    best_score, best = score, schedule
                    if score == 0:
                        break
            temperature = max(0.01, temperature*0.96)
    except TimeoutError:
        pass  # Đã có lịch hợp lệ trước khi thử tối ưu.
    return best
