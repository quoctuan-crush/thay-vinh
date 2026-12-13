import random
from ..rooms.allocate import pack, materialize


def construct(p, method, seed, *, preferred=None, pheromones=None, attempts=3000):
    """Tô màu và quay lui có giới hạn. EXACT duyệt hết miền hoặc dừng khi hết giờ."""
    rng = random.Random(seed)
    remaining = dict.fromkeys(p.courses)
    assigned = {}
    grouped = {s: set() for s in p.slots}
    frames = []
    visited = 0

    def saturation(c):
        colors = {assigned[n] for n in p.adj[c] if n in assigned}
        return (-len(colors), -len(p.adj[c]), len(p.domains[c]), c)

    def options(c):
        used = {assigned[n] for n in p.adj[c] if n in assigned}
        possible = [s for s in p.domains[c] if s not in used and len(grouped[s]) < p.room_limit[s]]
        if pheromones is not None:
            return sorted(possible, key=lambda s: rng.expovariate(pheromones.get((c,s), 1)/(1+len(grouped[s]))))
        if preferred is not None:
            return sorted(possible, key=lambda s: (s != preferred.get(c), rng.random()))
        if method == "BF":
            return sorted(possible, key=lambda s: p.seats[s][False] - sum(p.sizes[x] for x in grouped[s]))
        return possible

    while remaining:
        p.check_time()
        depth = len(assigned)
        if depth == len(frames):
            if method == "WP":
                c = min(remaining, key=lambda x: (-len(p.adj[x]), len(p.domains[x]), x))
            elif method in ("FF", "BF"):
                c = next(iter(remaining))
            else:
                c = min(remaining, key=saturation)
            frames.append((c, iter(options(c))))
        c, candidates = frames[-1]
        for s in candidates:
            visited += 1
            if attempts is not None and visited > attempts + len(p.courses):
                return None
            if pack(p, s, [*grouped[s], c]) is not None:
                remaining.pop(c)
                assigned[c] = s
                grouped[s].add(c)
                break
        else:
            frames.pop()
            if depth == 0:
                return None
            prev, slot = assigned.popitem()
            grouped[slot].remove(prev)
            remaining[prev] = None
    return materialize(p, assigned)
