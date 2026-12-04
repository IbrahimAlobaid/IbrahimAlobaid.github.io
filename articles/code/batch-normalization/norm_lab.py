"""Lesson 4. Extract the lesson archive, install PyTorch, then run python norm_lab.py.
Use --export to also regenerate the browser's diagnostic checkpoints.
"""
import json
import math
from pathlib import Path
import sys

import torch
from torch import nn
import torch.nn.functional as F

from bigram_lab import split_names
from context_lab import dataset

HERE = Path(__file__).resolve().parent
STEPS = (0, 25, 100, 400, 800)
RATE = .08


class NameModel(nn.Module):
    def __init__(self, mode="scaled", seed=41):
        super().__init__()
        self.c = nn.Embedding(27, 4)
        self.hidden = nn.ModuleList([nn.Linear(12, 32, bias=False), nn.Linear(32, 32, bias=False)])
        self.norm = nn.ModuleList([nn.BatchNorm1d(32) if mode == "bn" else nn.Identity() for _ in self.hidden])
        self.out = nn.Linear(32, 27)
        g = torch.Generator().manual_seed(seed)
        with torch.no_grad():
            self.c.weight.normal_(generator=g)
            for layer in self.hidden:
                std = 1. if mode == "raw" else (5/3) / math.sqrt(layer.in_features)
                layer.weight.normal_(std=std, generator=g)
            self.out.weight.normal_(std=1. if mode == "raw" else .05, generator=g)
            self.out.bias.zero_()

    def forward(self, x, trace=None):
        h = self.c(x).flatten(1)
        for layer, norm in zip(self.hidden, self.norm):
            z = norm(layer(h))
            h = torch.tanh(z)
            if trace is not None:
                z.retain_grad()
                trace.append((z, h))
        return self.out(h)


def normalize(x, gamma=1., beta=0., eps=1e-5):
    """Training-mode normalization of a B-by-F tensor, separately per feature."""
    mean = x.mean(0, keepdim=True)
    var = x.var(0, correction=0, keepdim=True)
    return gamma * (x - mean) / torch.sqrt(var + eps) + beta


@torch.no_grad()
def fold(linear, bn):
    """Fuse a PyTorch Linear followed by an affine BatchNorm1d in evaluation mode."""
    if bn.training or not bn.track_running_stats:
        raise ValueError("Folding needs fixed running statistics in evaluation mode.")
    scale = bn.weight / torch.sqrt(bn.running_var + bn.eps)
    bias = 0. if linear.bias is None else linear.bias
    return linear.weight * scale[:, None], (bias - bn.running_mean) * scale + bn.bias


@torch.no_grad()
def validation_loss(model, x, y):
    model.eval()
    total = sum(F.cross_entropy(model(xb), yb, reduction="sum").item()
                for xb, yb in zip(x.split(4096), y.split(4096)))
    model.train()
    return total / len(y)


def distribution(values, low, high, bins=16):
    values = values.detach().clamp(low, high)
    return torch.histc(values, bins=bins, min=low, max=high).to(torch.int64).tolist()


def diagnose(layer, z, h):
    gradient = z.grad
    weight_std = layer.weight.detach().std(correction=0).item()
    grad_std = layer.weight.grad.std(correction=0).item()
    return {
        "hStd": h.detach().std(correction=0).item(),
        "sat": (h.detach().abs() > .97).float().mean().item(),
        "dzStd": gradient.std(correction=0).item(),
        "ratio": RATE * grad_std / weight_std,
        "activation": distribution(h, -1., 1.),
        "gradient": distribution(gradient, -.01, .01),
    }


def experiment(words):
    train, dev, _ = split_names(words)
    x, y = dataset(train, 3)
    xd, yd = dataset(dev, 3)
    results = {}
    for mode in ("raw", "scaled", "bn"):
        model = NameModel(mode)
        optimizer = torch.optim.SGD(model.parameters(), lr=RATE)
        batch_rng = torch.Generator().manual_seed(73)
        run = {}
        for step in range(STEPS[-1] + 1):
            save = step in STEPS
            # Evaluate *before* the training forward, which changes BN's buffers.
            dev_loss = validation_loss(model, xd, yd) if save else None
            indices = torch.randint(len(y), (64,), generator=batch_rng)
            trace = [] if save else None
            optimizer.zero_grad(set_to_none=True)
            loss = F.cross_entropy(model(x[indices], trace), y[indices])
            loss.backward()
            if save:
                run[step] = {"batchLoss": loss.item(), "devLoss": dev_loss,
                             "layers": [diagnose(layer, z, h) for layer, (z, h) in zip(model.hidden, trace)]}
            if step < STEPS[-1]:
                optimizer.step()
        results[mode] = run
    return results


if __name__ == "__main__":
    torch.set_num_threads(1)
    data = experiment((HERE / "names.txt").read_text(encoding="utf8").splitlines())
    for mode, run in data.items():
        print(mode, "initial batch loss", round(run[0]["batchLoss"], 4),
              "final validation loss", round(run[800]["devLoss"], 4))
    if "--export" in sys.argv:
        (HERE / "norm-checkpoints.js").write_text(
            "const NormRuns = " + json.dumps(data, separators=(",", ":")) + ";\n", encoding="utf8")
