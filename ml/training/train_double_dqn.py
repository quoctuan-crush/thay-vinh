"""Fit on TRAIN and allow a release only when the VAL checkpoint passes."""
from copy import deepcopy
import json
from pathlib import Path
from random import Random
import sys

import numpy as np
import torch

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / p) for p in ("packages/exam-core/src", "packages/rl-policy/src", "ml")]
from exam_core import assess
from exam_core.rl_env import ScheduleEnv
from rl_policy import refine
from rl_policy.attention_dqn import MaskableAttentionDQN
from rl_policy.checkpoint import encode, decode, publish
from dataset import BASE, case, config, read_splits
from replay_buffer import ReplayBuffer


def step(model, target, optimizer, memory, cfg):
    x, mask, act, reward, next_x, next_mask, terminal = memory.sample(cfg["batchSize"])
    q = model(x, mask).gather(1, act[:, None]).squeeze(1)
    with torch.no_grad():
        # Double DQN uses the online model for choice and frozen target for valuation.
        best = model(next_x, next_mask).argmax(dim=1, keepdim=True)
        future = target(next_x, next_mask).gather(1, best).squeeze(1)
        expected = reward.float() + cfg["discount"] * (~terminal) * future
    loss = torch.nn.functional.smooth_l1_loss(q, expected)
    optimizer.zero_grad()
    loss.backward()
    torch.nn.utils.clip_grad_norm_(model.parameters(), 2)
    optimizer.step()


def validate(model, sources, cfg):
    weights = decode(encode(model))
    before = after = count = 0
    for sid in sources:
        for variant in cfg["variants"]:
            snapshot, initial = case(sid, variant)
            check = lambda schedule: assess(snapshot, schedule)
            baseline = check(initial)
            if baseline is None:
                raise ValueError("Lịch gốc trên VAL không hợp lệ.")
            result = refine(weights, snapshot, initial, baseline, cfg["steps"], float("inf"), check, variant)
            final = check(result["schedule"])
            if final is None or final > baseline or final != result["finalPenalty"]:
                raise ValueError("Mô hình tạo kết quả sai trên VAL.")
            before += baseline
            after += final
            count += 1
    return {"cases": count, "baselineTotal": before, "finalTotal": after}


def train():
    cfg = config()
    splits = read_splits()
    seed = cfg["seed"]
    torch.set_num_threads(1)
    torch.manual_seed(seed)
    rng = Random(seed)
    online = MaskableAttentionDQN()
    target = deepcopy(online).eval()
    optimizer = torch.optim.Adam(online.parameters(), lr=cfg["learningRate"])
    memory = ReplayBuffer(cfg["bufferSize"], rng)
    best = None
    updates = 0
    for episode in range(1, cfg["episodes"] + 1):
        sid = rng.choice(splits["TRAIN"])
        snapshot, start = case(sid, rng.randrange(10000))
        check = lambda schedule: assess(snapshot, schedule)
        score = check(start)
        if score is None:
            raise ValueError("Lịch khởi tạo sai.")
        env = ScheduleEnv(snapshot, start, score, cfg["steps"], check)
        x, info = env.reset(seed=seed + episode)
        epsilon = max(0.10, 1 - 1.15 * episode / cfg["episodes"])
        while True:
            mask = info["action_mask"]
            if rng.random() < epsilon:
                action = int(rng.choice(np.flatnonzero(mask)))
            else:
                with torch.no_grad():
                    action = int(online(torch.tensor(x), torch.tensor(mask)).argmax())
            next_x, reward, terminated, truncated, info = env.step(action)
            done = terminated or truncated
            memory.push(x, mask, action, reward, next_x, info["action_mask"], done)
            if len(memory) >= cfg["batchSize"]:
                step(online, target, optimizer, memory, cfg)
                updates += 1
                if updates % cfg["targetInterval"] == 0:
                    target.load_state_dict(online.state_dict())
            x = next_x
            if done:
                break
        if episode % cfg["valEvery"] == 0 or episode == cfg["episodes"]:
            val = validate(online, splits["VAL"], cfg)
            print("episode", episode, "updates", updates, "VAL", val, flush=True)
            if updates and val["finalTotal"] < val["baselineTotal"] and (
                best is None or val["finalTotal"] < best[0]["finalTotal"]
            ):
                best = val, deepcopy(online).eval(), episode
    if best is None:
        raise ValueError("Không có mô hình giảm tổng điểm trên VAL. Giữ phiên bản hiện tại.")
    metrics, model, episode = best
    output = BASE / "artifacts"
    output.mkdir(exist_ok=True)
    torch.save(model.state_dict(), output / "demo.pt")
    manifest = publish(BASE / "registry", model, dict(
        data="synthetic-v1", seed=seed, episode=episode, validation=metrics,
        description="Synthetic demo only",
    ))
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    train()
