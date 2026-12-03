from pathlib import Path
import torch
from bigram_lab import split_names
from context_lab import dataset, initialize, train_step, evaluate

def compare(words):
    """Use equal parameter budgets and identical minibatch indices for both windows."""
    torch.set_num_threads(1)
    train, dev, _ = split_names(words)
    for k, width in ((1, 34), (3, 30)):
        x, y = dataset(train, k)
        validation = dataset(dev, k)
        for seed in (17, 42, 83):
            weights = initialize(k=k, h=width, seed=seed)
            batches = torch.Generator().manual_seed(73)
            for step in range(3000):
                ids = torch.randint(len(y), (64,), generator=batches)
                train_step(weights, x[ids], y[ids], .15 if step < 1500 else .05)
            count = sum(w.numel() for w in weights.values())
            print(k, width, seed, count, f"{evaluate(weights, validation):.5f}", flush=True)

if __name__ == "__main__":
    compare((Path(__file__).with_name("names.txt")).read_text(encoding="utf8").splitlines())
