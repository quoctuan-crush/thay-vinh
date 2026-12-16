import random
from .greedy import construct
from ..validation.validate_schedule import score_if_valid


def population(p, method, seed):
    rng = random.Random(seed)
    best = None
    parents = []
    pheromones = {}
    try:
        for generation in range(6):
            pool = []
            for member in range(6):
                p.check_time()
                options = {}
                if generation or member:
                    if method == "GA":
                        # Lai hai phương án tốt, đột biến bằng cách bỏ ưu tiên ở vài môn.
                        prefer = {}
                        if parents:
                            pair = rng.choices(parents, k=2)
                            prefer = {c:rng.choice(pair)[c] for c in p.courses if rng.random() > .15}
                        options["preferred"] = prefer
                    else:
                        options["pheromones"] = pheromones
                result = construct(p, "DSATUR", rng.randrange(2**32), attempts=300, **options)
                score = score_if_valid(p, result)
                if score is None:
                    continue
                if best is None or score < best[0]:
                    best = score, result
                    if not score:
                        return result
                pool.append((score, {r["courseId"]: r["slotId"] for r in result}))
            pool.sort(key=lambda x:x[0])
            parents = [plan for _,plan in pool[:3]]
            if method == "ACO":
                pheromones = {key:.8*value for key,value in pheromones.items()}
                for rank, plan in enumerate(parents):
                    for key in plan.items():
                        pheromones[key] = pheromones.get(key,1) + 2/(1+rank)
    except TimeoutError:
        if best is None:
            raise
    return best[1] if best else None
