from collections import deque
import numpy as np
import torch


class ReplayBuffer:
    def __init__(self, capacity, rng):
        self.buffer = deque(maxlen=capacity)
        self.rng = rng

    def push(self, *transition):
        self.buffer.append(transition)

    def sample(self, count):
        transitions = self.rng.sample(self.buffer, count)
        return tuple(torch.as_tensor(np.stack(field)) for field in zip(*transitions))

    def __len__(self):
        return len(self.buffer)
