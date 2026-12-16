import logging
from copy import deepcopy
from time import monotonic

from src.backend.src.services.exam_core import solve
from src.backend.src.services.exam_core.validation.validate_schedule import score_if_valid, verify
from src.backend.src.services.rl_policy import optimize

logger = logging.getLogger(__name__)


def solve_run(problem, algorithm, seed, config, model):
    started = monotonic()
    deadline = started + config.limitMs / 1000
    base = solve(problem, algorithm, seed, config.limitMs)
    base.update(algorithm=algorithm, seed=seed)
    if base["status"] == "SUCCEEDED":
        base.update(modelVersion=None, rlSteps=0)
        if config.enableRl:
            try:
                refine(base, problem, config.maxRlSteps, deadline, model)
            except Exception:
                logger.exception("Giữ lịch gốc sau lỗi tối ưu %s, seed %s", algorithm, seed)
                base.update(reason="RL_INFERENCE_FAILED")
        else:
            base.update(reason="RL_DISABLED")
    base["elapsedMs"] = round((monotonic() - started) * 1000)
    return base


def refine(base, problem, max_steps, deadline, model):
    if base["baselinePenalty"] <= 0 or len(problem.slots) < 2:
        base.update(reason="NO_STRICT_IMPROVEMENT")
        return
    if not model[1]["ready"]:
        base.update(reason=model[1]["reason"])
        return
    if monotonic() >= deadline:
        base.update(reason="RL_TIMEOUT")
        return
    attempt = optimize(problem.snapshot, deepcopy(base["baselineSchedule"]), base["baselinePenalty"],
                       max_steps, deadline, policy=model,
                       evaluate=lambda candidate: score_if_valid(problem, candidate), seed=base['seed'])
    if monotonic() >= deadline:
        base.update(reason="RL_TIMEOUT")
        return
    if attempt.get("modelVersion") not in (None, model[1]["version"]):
        base.update(reason="MODEL_VERSION_MISMATCH")
        return
    base.update(rlSteps=attempt.get("rlSteps", 0), modelVersion=attempt.get("modelVersion"),
                reason=attempt["reason"])
    if attempt["optimization"] != "RL_APPLIED":
        return
    # Kiểm định độc lập trên bản chụp trước khi thay thế lịch gốc.
    plan = attempt["schedule"]
    score = score_if_valid(problem, plan)
    if score is None or score >= base["baselinePenalty"] or score != attempt["finalPenalty"]:
        base.update(reason="INVALID_IMPROVEMENT")
        return
    if monotonic() >= deadline:
        base.update(reason="RL_TIMEOUT")
        return
    base.update(schedule=plan, finalPenalty=score, penaltyComponents=verify(problem, plan),
                optimization="RL_APPLIED", slotsUsed=len({row["slotId"] for row in plan}))
