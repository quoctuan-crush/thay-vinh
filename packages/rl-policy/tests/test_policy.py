"""Tests use small synthetic cases, no network or configured database."""
import copy
import json
import os
from pathlib import Path
import sys
import tempfile
from time import monotonic
import unittest
from unittest.mock import patch

import numpy as np

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / p) for p in ("packages/exam-core/src", "packages/rl-policy/src", "ml")]
from exam_core import assess
from exam_core.rl_env import ScheduleEnv
from dataset import case, read_splits
from rl_policy import model_status, optimize
from rl_policy.checkpoint import encode, decode, predict


class TestPolicy(unittest.TestCase):
    def setUp(self):
        self.snapshot, self.start = case(11, 17)
        self.initial = copy.deepcopy(self.start)
        self.check = lambda x: assess(self.snapshot, x)
        self.score = self.check(self.start)
        self.assertGreater(self.score, 0)
        env = patch.dict(os.environ, {"RL_MODEL_DIR": str(ROOT / "ml" / "registry")})
        env.start()
        self.addCleanup(env.stop)

    def call(self, check=None, seconds=2):
        result = optimize(self.snapshot, self.start, self.score, 4,
                          monotonic() + seconds, evaluate=check or self.check, seed=17)
        self.assertEqual(self.start, self.initial)
        return result

    def test_improvement_is_valid_and_strict(self):
        self.assertTrue(model_status()["ready"])
        result = self.call()
        self.assertEqual(result["optimization"], "RL_APPLIED")
        self.assertLess(result["finalPenalty"], self.score)
        self.assertEqual(self.check(result["schedule"]), result["finalPenalty"])

    def test_stop_is_unconditionally_available(self):
        env = ScheduleEnv(self.snapshot, self.start, self.score, 4, lambda _: None)
        obs, info = env.reset(seed=7)
        self.assertEqual(obs.shape[0], len(info["action_mask"]))
        self.assertEqual(list(info["action_mask"].nonzero()[0]), [0])
        with self.assertRaises(ValueError):
            env.step(1)
        _, reward, terminated, truncated, _ = env.step(0)
        self.assertTrue(terminated)
        self.assertFalse(truncated)
        self.assertEqual(reward, 0)

    def test_equal_or_invalid_proposal_never_replaces_baseline(self):
        for checker in (lambda _: self.score, lambda _: None, lambda _: float("nan")):
            result = self.call(checker)
            self.assertEqual(result["schedule"], self.initial)
            self.assertEqual(result["optimization"], "BASELINE_KEPT")

    def test_inference_failure_and_deadline(self):
        with patch("rl_policy.predict", side_effect=FloatingPointError):
            result = self.call()
            self.assertEqual(result["reason"], "RL_INFERENCE_FAILED")
            self.assertEqual(result["schedule"], self.initial)
        self.assertEqual(self.call(seconds=-1)["reason"], "RL_TIMEOUT")

    def test_absent_corrupt_and_incompatible_model(self):
        with tempfile.TemporaryDirectory(dir=ROOT / "packages" / "rl-policy" / "tests") as directory:
            with patch.dict(os.environ, {"RL_MODEL_DIR": directory}):
                self.assertEqual(self.call()["reason"], "MODEL_NOT_READY")
                source = ROOT / "ml" / "registry"
                m = json.loads((source / "model-manifest.json").read_text())
                path = Path(directory) / (m["version"] + ".json")
                path.write_text("{}")
                target = Path(directory) / "model-manifest.json"
                target.write_text(json.dumps(m))
                self.assertFalse(model_status()["ready"])
                self.assertEqual(self.call()["reason"], "MODEL_INVALID")
                path.write_bytes((source / path.name).read_bytes())
                m["actionVersion"] += 1
                target.write_text(json.dumps(m))
                self.assertEqual(self.call()["reason"], "MODEL_INVALID")

    def test_no_split_overlap(self):
        read_splits()
        with tempfile.TemporaryDirectory(dir=ROOT / "packages" / "rl-policy" / "tests") as directory:
            path = Path(directory) / "split.json"
            path.write_text(json.dumps(dict(source="synthetic-v1", TRAIN=[1], VAL=[2], TEST=[1])))
            with self.assertRaises(ValueError):
                read_splits(path)

    def test_serving_matches_training_including_mask(self):
        try:
            import torch
        except ImportError:
            self.skipTest("PyTorch chỉ cần khi huấn luyện.")
        from rl_policy.attention_dqn import MaskableAttentionDQN
        torch.manual_seed(17)
        model = MaskableAttentionDQN().eval()
        env = ScheduleEnv(self.snapshot, self.start, self.score, 4, self.check)
        x, info = env.reset(seed=17)
        mask = info["action_mask"]
        with torch.no_grad():
            expected = model(torch.tensor(x), torch.tensor(mask)).numpy()
        actual = predict(decode(encode(model)), x, mask)
        np.testing.assert_allclose(actual, expected, atol=1e-6, rtol=1e-5)
        self.assertTrue(np.isneginf(actual[~mask]).all())


if __name__ == "__main__":
    unittest.main()
