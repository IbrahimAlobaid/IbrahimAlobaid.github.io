"""Factorial initialization comparison on held-out names. Run inside the lab folder."""
from pathlib import Path
import math

import torch
from torch.nn import functional as F

from bigram_lab import split_names
from context_lab import dataset
from norm_lab import NameModel, RATE, validation_loss


def compare(words):
    torch.set_num_threads(1)
    train, dev, _ = split_names(words)
    x, y = dataset(train, 3)
    xd, yd = dataset(dev, 3)
    print("seed hidden_scaled output_scaled initial_batch_nll saturation_L2 validation_800")
    for seed in (17, 41, 83):
        for hidden_scaled in (False, True):
            for output_scaled in (False, True):
                model = NameModel("raw", seed=seed)
                with torch.no_grad():
                    if hidden_scaled:
                        for layer in model.hidden:
                            layer.weight.mul_((5 / 3) / math.sqrt(layer.in_features))
                    if output_scaled:
                        model.out.weight.mul_(.05)
                batches = torch.Generator().manual_seed(73)
                opt = torch.optim.SGD(model.parameters(), lr=RATE)
                for step in range(800):
                    indices = torch.randint(len(y), (64,), generator=batches)
                    trace = [] if step == 0 else None
                    scores = model(x[indices], trace)
                    loss = F.cross_entropy(scores, y[indices])
                    if step == 0:
                        start = loss.item()
                        sat = (trace[-1][1].detach().abs() > .97).float().mean().item()
                    opt.zero_grad(set_to_none=True)
                    loss.backward()
                    opt.step()
                dev_loss = validation_loss(model, xd, yd)
                print(seed, int(hidden_scaled), int(output_scaled), f"{start:.4f}", f"{sat:.4f}", f"{dev_loss:.4f}", flush=True)


if __name__ == "__main__":
    compare(Path(__file__).with_name("names.txt").read_text(encoding="utf8").splitlines())
