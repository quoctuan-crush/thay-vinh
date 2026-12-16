from copy import copy
from time import monotonic

from ..graph.bounds import precheck
from ..problem import InvalidSnapshot, Problem
from ..scoring.penalty import weighted
from ..validation.validate_schedule import verify
from .exact import MAX_EXACT_COURSES, exact
from .greedy import construct
from .local_search import improve
from .population import population

ALGORITHMS = ("WP", "DSATUR", "FF", "BF", "EXACT", "TABU", "SA", "GA", "ACO")


def solve(snapshot, algorithm="DSATUR", seed=0, limit_ms=2000):
    started = monotonic()

    def finish(status, reason, **result):
        return dict(status=status, reason=reason, elapsedMs=round((monotonic()-started)*1000), **result)

    if algorithm not in ALGORITHMS:
        return finish("FAILED", "UNKNOWN_ALGORITHM")
    prepared = isinstance(snapshot, Problem)
    courses = snapshot.courses if prepared else snapshot["courses"]
    if algorithm == "EXACT" and len(courses) > MAX_EXACT_COURSES:
        return finish("SKIPPED", "EXACT_SIZE_LIMIT")
    try:
        deadline = started + limit_ms / 1000
        if prepared:
            # The batch shares read-only graph and resource tables, never a run's clock.
            p = copy(snapshot)
            p.deadline = deadline
            p.check_time()
        else:
            p = Problem(snapshot, deadline)
            precheck(p)
        if algorithm == "EXACT":
            schedule = exact(p, seed)
        elif algorithm in ("GA","ACO"):
            schedule = population(p, algorithm, seed)
        elif algorithm in ("SA", "TABU"):
            schedule = improve(p, algorithm, seed)
        else:
            schedule = construct(p, algorithm, seed)
        if schedule is None:
            return finish("FAILED", "INFEASIBLE" if algorithm == "EXACT" else "NO_SOLUTION_FOUND")
        counts = verify(p, schedule)
        penalty = weighted(p, counts)
        return finish("SUCCEEDED", "BASELINE", schedule=schedule, baselineSchedule=schedule,
                      finalPenalty=penalty, baselinePenalty=penalty, penaltyComponents=counts,
                      optimization="BASELINE_KEPT", slotsUsed=len({e["slotId"] for e in schedule}))
    except TimeoutError:
        return finish("TIMEOUT", "DEADLINE_EXCEEDED")
    except InvalidSnapshot as error:
        return finish("FAILED", "SNAPSHOT_INFEASIBLE", details=error.details)
