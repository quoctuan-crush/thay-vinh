"""Export bounded tensor data. Serving never unpickles a model or runs model code."""
from hashlib import sha256
import json
from pathlib import Path

import numpy as np
from src.backend.src.services.exam_core.rl_env import FEATURES

WIDTH = 12
SCHEMA = {"architecture": "MaskableAttentionDQN/1", "observationVersion": 1, "actionVersion": 1}
DIMENSIONS = {"encoder": (WIDTH, FEATURES), "attention": (1, WIDTH),
              "head": (WIDTH, 2 * WIDTH), "value": (1, WIDTH)}


def encode(model):
    tensors = {k: t.detach().cpu().tolist() for k, t in model.state_dict().items()}
    return json.dumps(tensors, ensure_ascii=True, allow_nan=False, separators=(",", ":")).encode()


def publish(directory, model, metadata):
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    data = encode(model)
    checksum = sha256(data).hexdigest()
    version = "dqn-" + checksum[:12]
    (directory / (version + ".json")).write_bytes(data)
    manifest = dict(metadata, **SCHEMA, version=version, sha256=checksum, approved=True)
    tmp = directory / "model-manifest.tmp"
    tmp.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(directory / "model-manifest.json")
    return manifest


def decode(data):
    obj = json.loads(data)
    weights = {}
    for name, shape in DIMENSIONS.items():
        for suffix, expected in ((".weight", shape), (".bias", (shape[0],))):
            key = name + suffix
            a = np.asarray(obj[key], dtype=np.float32)
            if a.shape != expected or not np.isfinite(a).all() or np.max(np.abs(a)) > 1e4:
                raise ValueError("Trọng số không đúng kích thước hoặc ngoài phạm vi.")
            weights[key] = a
    return weights


def predict(weights, features, mask):
    """Equivalent to one MaskableAttentionDQN forward pass on CPU."""
    def linear(x, name):
        return x @ weights[name + ".weight"].T + weights[name + ".bias"]

    hidden = np.tanh(linear(features, "encoder"))
    logits = linear(hidden, "attention").ravel()
    logits[~mask] = -np.inf
    probs = np.exp(logits - logits.max())
    context = (probs / probs.sum()) @ hidden
    state = np.concatenate((hidden, np.broadcast_to(context, hidden.shape)), axis=1)
    q = linear(np.tanh(linear(state, "head")), "value").ravel()
    if not np.isfinite(q).all():
        raise FloatingPointError("Giá trị Q không hợp lệ.")
    return np.where(mask, q, -np.inf)
