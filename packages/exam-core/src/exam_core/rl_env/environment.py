"""Gymnasium-style reset/step API, free of PyTorch and HTTP dependencies."""
from copy import deepcopy
from math import isfinite
from random import Random
from time import monotonic

import numpy as np

from .actions import proposals

ACTIONS, FEATURES = 25, 9


class ScheduleEnv:
    """Index 0 always means STOP. Invalid candidates and padding are masked off."""

    def __init__(self, snapshot, schedule, baseline_penalty, max_steps, evaluate, deadline=float("inf")):
        self.snapshot = snapshot
        self.initial = deepcopy(schedule)
        self.baseline = float(baseline_penalty)
        self.scale = max(1.0, self.baseline)
        self.limit = max(1, min(max_steps, 100))
        self.evaluate = evaluate
        self.deadline = deadline

    def reset(self, *, seed=0, options=None):
        self.rng = Random(seed)
        self.state = self.initial
        self.penalty = self.baseline
        self.steps = 0
        self.done = False
        return self._observe()

    def _observe(self):
        features = np.zeros((ACTIONS, FEATURES), dtype=np.float32)
        self.mask = np.zeros(ACTIONS, dtype=bool)
        self.mask[0] = True
        self.choices = {0: ("stop", self.state, self.penalty)}
        score = min(3.0, self.penalty / self.scale)
        progress = self.steps / self.limit
        features[0] = [1, 0, 0, 0, score, 0, 0, 0, progress]
        if not self.done and self.penalty > 0:
            moves = proposals(self.snapshot, self.state, self.rng, self.deadline, ACTIONS - 1)
            for index, (kind, other, course) in enumerate(moves, 1):
                if monotonic() >= self.deadline:
                    raise TimeoutError
                cost = self.evaluate(other)
                if cost is None or not isfinite(cost) or cost < 0:
                    continue
                room_delta = len(self.state[course]["rooms"]) - len(other[course]["rooms"])
                features[index] = [
                    0, kind == "move", kind == "swap", kind == "room",
                    score, max(-2.0, (self.penalty - cost) / self.scale),
                    np.clip(room_delta, -2, 2) / 2, self.state[course]["date"] != other[course]["date"],
                    progress,
                ]
                self.mask[index] = True
                self.choices[index] = (kind, other, cost)
        return features, {"action_mask": self.mask.copy(), "penalty": self.penalty}

    def step(self, action):
        if self.done:
            raise RuntimeError("Phải gọi reset trước khi mở lượt mới.")
        if action not in self.choices:
            raise ValueError("Hành động không hợp lệ.")
        kind, candidate, next_cost = self.choices[action]
        reward = (self.penalty - next_cost) / self.scale
        self.state, self.penalty = candidate, next_cost
        self.steps += 1
        terminated = action == 0 or next_cost == 0
        truncated = self.steps >= self.limit and not terminated
        self.done = terminated or truncated
        obs, info = self._observe()
        return obs, reward, terminated, truncated, {**info, "action": kind}
