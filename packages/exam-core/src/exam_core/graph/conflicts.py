from collections import Counter
from itertools import combinations


def build_conflicts(p, groups):
    # Gộp sinh viên có cùng danh sách đăng ký trước khi đếm trên từng cạnh.
    adj = {cid: Counter() for cid in p.courses}
    for courses, shared in Counter(tuple(sorted(g)) for g in groups if len(g) > 1).items():
        p.check_time()
        for a, b in combinations(courses, 2):
            adj[a][b] += shared
            adj[b][a] += shared
    return adj
