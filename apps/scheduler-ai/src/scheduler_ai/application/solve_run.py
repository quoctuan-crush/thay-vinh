import logging
from copy import deepcopy
from time import monotonic

from exam_core import solve
from exam_core.problem import Problem
from exam_core.validation.validate_schedule import score_if_valid, verify
from rl_policy import model_status, optimize

from ..api.schemas import SolveRequest

logger = logging.getLogger("uvicorn.error")


def solve_run(request: SolveRequest):
    started = monotonic()
    snapshot = request.snapshot.model_dump(exclude_none=True)
    deadline = started + request.limitMs / 1000
    base = solve(snapshot, request.algorithm, request.seed,
                 max(0, (deadline - monotonic()) * 1000))
    base.update(runId=request.runId, algorithm=request.algorithm, seed=request.seed)
    if base["status"] == "SUCCEEDED":
        base.update(modelVersion=None, rlSteps=0)
        try:
            refine(base, request, snapshot, deadline)
        except Exception:
            logger.exception("Giữ lịch gốc sau lỗi tối ưu lượt %s", request.runId)
            base.update(reason="RL_INFERENCE_FAILED")
    base["elapsedMs"] = round((monotonic()-started) * 1000)
    logger.info("Lượt %s · %s · %s · %d ms", request.runId, request.algorithm, base["status"], base["elapsedMs"])
    return base


def refine(base, request, snapshot, deadline):
    if not request.enableRl:
        base.update(reason="RL_DISABLED")
        return
    if base["baselinePenalty"] <= 0 or len(snapshot["slots"]) < 2:
        base.update(reason="NO_STRICT_IMPROVEMENT")
        return
    model = model_status()
    if not model["ready"] or ("modelVersion" in request.model_fields_set and request.modelVersion is None):
        base.update(reason=model["reason"] if not model["ready"] else "MODEL_NOT_READY")
        return
    if ((request.modelVersion and request.modelVersion != model["version"])
            or (request.modelHash and request.modelHash != model["sha256"])):
        base.update(reason="MODEL_VERSION_MISMATCH")
        return
    if monotonic() >= deadline:
        base.update(reason="RL_TIMEOUT")
        return
    problem = Problem(snapshot)
    attempt = optimize(snapshot, deepcopy(base["baselineSchedule"]), base["baselinePenalty"],
                       request.maxRlSteps, deadline,
                       evaluate=lambda candidate: score_if_valid(problem, candidate), seed=request.seed)
    if monotonic() >= deadline:
        base.update(reason="RL_TIMEOUT")
        return
    if attempt.get("modelVersion") not in (None, model["version"]):
        base.update(reason="MODEL_VERSION_MISMATCH")
        return
    base.update(rlSteps=attempt.get("rlSteps", 0), modelVersion=attempt.get("modelVersion"),
                reason=attempt["reason"], rlTrace=attempt.get("rlTrace", []))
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
