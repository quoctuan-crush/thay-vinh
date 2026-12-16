"""The same policy is exported as numerical tensors for NumPy serving."""
import torch
from torch import nn

from src.backend.src.services.exam_core.rl_env import FEATURES
from .checkpoint import WIDTH


class MaskableAttentionDQN(nn.Module):
    def __init__(self):
        super().__init__()
        self.encoder = nn.Linear(FEATURES, WIDTH)
        self.attention = nn.Linear(WIDTH, 1)
        self.head = nn.Linear(2 * WIDTH, WIDTH)
        self.value = nn.Linear(WIDTH, 1)

    def forward(self, features, mask):
        hidden = self.encoder(features).tanh()
        logits = self.attention(hidden).squeeze(-1)
        weights = logits.masked_fill(~mask, -torch.inf).softmax(-1)
        context = (hidden * weights.unsqueeze(-1)).sum(-2, keepdim=True)
        states = torch.cat((hidden, context.expand_as(hidden)), dim=-1)
        q = self.value(self.head(states).tanh()).squeeze(-1)
        if not torch.isfinite(q).all():
            raise FloatingPointError("Mạng trả giá trị Q không hữu hạn.")
        return q.masked_fill(~mask, -torch.inf)
