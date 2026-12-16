"""Run a validated local model within the solver's remaining time budget."""
from functools import lru_cache
from hashlib import sha256
import json
from math import isfinite
import os
from pathlib import Path
from time import monotonic

from config.settings import ROOT
from ..exam_core.rl_env import ScheduleEnv
from .checkpoint import SCHEMA, decode, predict


@lru_cache(maxsize=2)
def _cached(path, manifest_bytes, model_bytes):
    meta = json.loads(manifest_bytes)
    if meta["approved"] is not True or any(meta[k] != v for k, v in SCHEMA.items()):
        raise ValueError
    checksum = sha256(model_bytes).hexdigest()
    if checksum != meta["sha256"] or meta["version"] != "dqn-" + checksum[:12]:
        raise ValueError
    return decode(model_bytes), dict(SCHEMA, version=meta["version"], sha256=checksum,
                                     ready=True, reason="READY")


def _load():
    directory = Path(os.getenv("RL_MODEL_DIR") or ROOT / "config" / "registry")
    manifest = directory / "model-manifest.json"
    if manifest.stat().st_size > 16_384:
        raise ValueError
    raw = manifest.read_bytes()
    meta = json.loads(raw)
    digest = meta["sha256"]
    if not isinstance(digest, str) or len(digest) != 64 or any(c not in "0123456789abcdef" for c in digest):
        raise ValueError
    model = directory / ("dqn-" + digest[:12] + ".json")
    if model.stat().st_size > 131_072:
        raise ValueError
    return _cached(str(directory), raw, model.read_bytes())


def load_policy():
    """Read and verify a single model for all runs of a batch."""
    try:
        weights, metadata = _load()
        return weights, metadata.copy()
    except FileNotFoundError:
        reason = "MODEL_NOT_READY"
    except (OSError, KeyError, ValueError, TypeError, OverflowError, RecursionError):
        reason = "MODEL_INVALID"
    return None, {"ready": False, "version": None, "reason": reason}


def model_status():
    return load_policy()[1]


def refine(weights, snapshot, schedule, baseline_penalty, max_steps, deadline, evaluate, seed):
    env = ScheduleEnv(snapshot, schedule, baseline_penalty, max_steps, evaluate, deadline)
    obs, info = env.reset(seed=seed)
    best, best_cost = schedule, baseline_penalty
    trace = []
    while monotonic() < deadline:
        mask = info["action_mask"]
        action = int(predict(weights, obs, mask).argmax()) if mask.sum() > 1 else 0
        obs, _, terminated, truncated, info = env.step(action)
        trace.append({"action": info["action"], "penalty": info["penalty"]})
        if info["penalty"] < best_cost:
            best, best_cost = env.state, info["penalty"]
        if terminated or truncated:
            break
    if monotonic() >= deadline:
        raise TimeoutError
    if best is not schedule:
        checked = evaluate(best)
        if monotonic() >= deadline:
            raise TimeoutError
        if checked is not None and isfinite(checked) and checked == best_cost and 0 <= checked < baseline_penalty:
            return dict(schedule=best, finalPenalty=checked, optimization="RL_APPLIED",
                        reason="STRICT_IMPROVEMENT", rlSteps=env.steps, rlTrace=trace)
    return dict(schedule=schedule, finalPenalty=baseline_penalty, optimization="BASELINE_KEPT",
                reason="NO_STRICT_IMPROVEMENT", rlSteps=env.steps, rlTrace=trace)


def optimize(snapshot, schedule, baseline_penalty, max_steps, deadline, *, evaluate, seed=0, policy=None):
    def keep(reason):
        return dict(schedule=schedule, finalPenalty=baseline_penalty,
                    optimization="BASELINE_KEPT", reason=reason, rlSteps=0)

    if max_steps < 1:
        return keep("RL_DISABLED")
    if baseline_penalty <= 0 or len(snapshot.get("slots", [])) < 2:
        return keep("NO_STRICT_IMPROVEMENT")
    if monotonic() >= deadline:
        return keep("RL_TIMEOUT")
    weights, meta = load_policy() if policy is None else policy
    if not meta["ready"]:
        return keep(meta["reason"])
    try:
        result = refine(weights, snapshot, schedule, baseline_penalty, max_steps, deadline, evaluate, seed)
        return dict(result, modelVersion=meta["version"])
    except TimeoutError:
        return keep("RL_TIMEOUT")
    except Exception:
        # Inference is optional. A failed proposal must never replace the verified baseline.
        return keep("RL_INFERENCE_FAILED")


__all__ = ["load_policy", "model_status", "optimize"]
