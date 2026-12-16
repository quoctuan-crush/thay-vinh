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

    order = sorted(remaining, key=lambda x: (-len(p.adj[x]), len(p.domains[x]), x)) if method == "WP" else []
    free = {s: p.seats[s][False] for s in p.slots}
    dynamic = method not in ("WP", "FF", "BF")
    colors = {c: {} for c in remaining} if dynamic else {}

    def update_neighbors(course, slot, delta):
        # Multiple adjacent courses may share a slot. Undo only this assignment.
        for neighbor in p.adj[course]:
            if neighbor in remaining:
                counts = colors[neighbor]
                n = counts.get(slot, 0) + delta
                if n:
                    counts[slot] = n
                else:
                    del counts[slot]

    def saturation(c):
        return (-len(colors[c]), -len(p.adj[c]), len(p.domains[c]), c)

    def options(c):
        used = colors[c] if dynamic else {assigned[n] for n in p.adj[c] if n in assigned}
        possible = [s for s in p.domains[c] if s not in used and len(grouped[s]) < p.room_limit[s]]
        if pheromones is not None:
            return sorted(possible, key=lambda s: rng.expovariate(pheromones.get((c,s), 1)/(1+len(grouped[s]))))
        if preferred is not None:
            return sorted(possible, key=lambda s: (s != preferred.get(c), rng.random()))
        if method == "BF":
            return sorted(possible, key=free.__getitem__)
        return possible

    while remaining:
        p.check_time()
        depth = len(assigned)
        if depth == len(frames):
            if method == "WP":
                c = order[depth]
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
                if dynamic:
                    update_neighbors(c, s, 1)
                elif method == "BF":
                    free[s] -= p.sizes[c]
                break
        else:
            frames.pop()
            if depth == 0:
                return None
            prev, slot = assigned.popitem()
            grouped[slot].remove(prev)
            remaining[prev] = None
            if dynamic:
                update_neighbors(prev, slot, -1)
            elif method == "BF":
                free[slot] += p.sizes[prev]
    return materialize(p, assigned)
