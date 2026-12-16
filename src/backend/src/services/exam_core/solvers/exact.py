from .greedy import construct

MAX_EXACT_COURSES = 16


def exact(problem, seed):
    # Tìm một nghiệm hợp lệ. Chỉ khi cạn miền mới kết luận vô nghiệm.
    return construct(problem, "EXACT", seed, attempts=None)
