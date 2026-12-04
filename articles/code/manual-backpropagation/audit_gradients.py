"""Compare whole-model directional checks and per-parameter errors on two small batches."""
import torch
from backward_lab import batch, forward, initial, manual, oracle


def candidates(p, x, targets, correction):
    _, correct = manual(p, x, targets, correction)
    f = forward(p, x, targets, correction)
    _, reference = oracle(p, x, targets, correction)
    overwritten = torch.zeros_like(p["C"])
    for token, signal in zip(x.flatten(), reference["emb"].flatten(0, 1)):
        overwritten[token] = signal
    q, normalized = reference["norm"], f["norm"]
    wrong_divisor = len(targets) - (1 - correction)
    dz = f["inv"] * (q - q.mean(0) - normalized * (q * normalized).sum(0) / wrong_divisor)
    embedding = (dz @ p["W1"].T).reshape_as(f["emb"])
    wrong_c = torch.zeros_like(p["C"]).index_add_(0, x.flatten(), embedding.flatten(0, 1))
    return {
        "manual": correct,
        "omit mean": {k: len(targets)*g for k, g in correct.items()},
        "wrong divisor": {**correct, "C": wrong_c, "W1": f["flat"].T @ dz, "b1": dz.sum(0)},
        "last lookup": {**correct, "C": overwritten},
    }


def direction(p, seed):
    generator = torch.Generator().manual_seed(seed)
    values = {k: torch.randn(w.shape, dtype=w.dtype, generator=generator) for k, w in p.items()}
    norm = sum(v.square().sum() for v in values.values()).sqrt()
    return {k: v/norm for k, v in values.items()}


def directional_error(p, x, targets, correction, gradients, vector, step=1e-5):
    def value(delta):
        shifted = {k: w + delta * vector[k] for k, w in p.items()}
        return forward(shifted, x, targets, correction)["loss"].item()
    numerical = (value(step) - value(-step)) / (2 * step)
    analytic = sum((gradients[k] * v).sum().item() for k, v in vector.items())
    return abs(analytic - numerical)


if __name__ == "__main__":
    torch.set_num_threads(1)
    p = initial()
    print("batch correction rule: max coordinate error | max of 4 directional errors")
    for name in ("A", "B"):
        x, y = batch(name)
        for c in (0, 1):
            _, ref = oracle(p, x, y, c)
            for rule, gradients in candidates(p, x, y, c).items():
                worst = max((gradients[k] - ref[k]).abs().max().item() for k in p)
                err = max(directional_error(p, x, y, c, gradients, direction(p, seed))
                          for seed in (11, 23, 37, 53))
                print(name, c, rule, f"{worst:.4g} | {err:.4g}")
