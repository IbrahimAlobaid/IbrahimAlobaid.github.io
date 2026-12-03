"""Character MLP. Place bigram_lab.py and names.txt beside this file; install torch.
Run 'python context_lab.py' for the full experiment; --export also refreshes the browser data.
"""
import json
from pathlib import Path
import sys

import torch
import torch.nn.functional as F
from bigram_lab import alphabet, counts, mean_nll, split_names

V = len(alphabet)
HERE = Path(__file__).resolve().parent
CHECKPOINTS = (0, 100, 500, 1500, 3000)


def windows(word, k):
    if k < 1 or not word or any(c not in alphabet[1:] for c in word):
        raise ValueError("Use a positive context length and a nonempty name drawn from a-z.")
    context = "." * k
    for target in word + ".":
        yield context, target
        context = (context + target)[-k:]


def dataset(words, k):
    xs, ys = [], []
    for word in words:
        for context, target in windows(word, k):
            xs.append([alphabet.index(letter) for letter in context])
            ys.append(alphabet.index(target))
    return torch.tensor(xs, dtype=torch.long), torch.tensor(ys, dtype=torch.long)


def initialize(k=3, d=2, h=32, seed=42):
    g = torch.Generator().manual_seed(seed)
    params = dict(C=torch.randn(V, d, generator=g),
                  W1=torch.randn(k*d, h, generator=g) / (k*d)**.5,
                  b1=torch.zeros(h), W2=.05*torch.randn(h, V, generator=g),
                  b2=torch.zeros(V))
    return {name: value.requires_grad_() for name, value in params.items()}


def logits(p, x):
    flat = p["C"][x].flatten(1)
    hidden = torch.tanh(flat @ p["W1"] + p["b1"])
    return hidden @ p["W2"] + p["b2"]


def train_step(p, x, y, rate):
    loss = F.cross_entropy(logits(p, x), y)
    for tensor in p.values():
        tensor.grad = None
    loss.backward()
    with torch.no_grad():
        for tensor in p.values():
            tensor -= rate * tensor.grad
    return loss.item()


@torch.no_grad()
def evaluate(p, data):
    x, y = data
    total = 0.
    for xb, yb in zip(x.split(8192), y.split(8192)):
        total += F.cross_entropy(logits(p, xb), yb, reduction="sum").item()
    return total / len(y)


@torch.no_grad()
def generate(p, k, seed=7, prefix="", temperature=1., limit=24):
    if temperature <= 0 or k*p["C"].shape[1] != p["W1"].shape[0]:
        raise ValueError("Use a positive temperature and the window length used to train the model.")
    if any(c not in alphabet[1:] for c in prefix) or limit < 1:
        raise ValueError("Use a prefix drawn from a-z and a positive sampling limit.")
    g = torch.Generator().manual_seed(seed)
    word = prefix
    for _ in range(limit):
        context = ("."*k + word)[-k:]
        x = torch.tensor([[alphabet.index(c) for c in context]])
        probs = (logits(p, x)[0] / temperature).softmax(0)
        target = alphabet[torch.multinomial(probs, 1, generator=g).item()]
        if target == ".":
            return word
        word += target
    return word + "…"


def experiment(words):
    parts = split_names(words)
    tables = [counts(part) for part in parts]
    results = {"sizes": [len(part) for part in parts],
               "baseline": [mean_nll(tables[0], table, 1) for table in tables],
               "runs": {}}
    for k in (1, 3):
        splits = [dataset(part, k) for part in parts]
        x, y = splits[0]
        p = initialize(k=k)
        batch_rng = torch.Generator().manual_seed(73)
        run = {}
        for step in range(CHECKPOINTS[-1]+1):
            if step in CHECKPOINTS:
                run[step] = {"nll": [evaluate(p, split) for split in splits],
                             "p": {key: tensor.detach().tolist() for key, tensor in p.items()}}
            if step < CHECKPOINTS[-1]:
                ids = torch.randint(len(y), (64,), generator=batch_rng)
                train_step(p, x[ids], y[ids], .15 if step < 1500 else .05)
        results["runs"][k] = run
    return results


if __name__ == "__main__":
    torch.set_num_threads(1)
    words = (HERE / "names.txt").read_text(encoding="utf8").splitlines()
    results = experiment(words)
    for k, run in results["runs"].items():
        print("context", k, [(step, round(snap["nll"][1], 4)) for step, snap in run.items()])
    if "--export" in sys.argv:
        (HERE / "context-weights.js").write_text(
            "const ContextData = " + json.dumps(results, separators=(",", ":")) + ";\n",
            encoding="utf8")
