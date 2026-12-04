"""Lesson 5. Install torch. Run python backward_lab.py to check the manual gradients.
--export regenerates the offline float64 autograd references. --names names.txt trains on names.
"""
import argparse
import json
from pathlib import Path

import torch
import torch.nn.functional as F

DTYPE = torch.float64
EPS = 1e-5
STEPS = (0, 1, 5, 20, 40)
RATES = (.05, .25)


def initial():
    values = {
        "C": [[0, 0], [1, 0], [0, 1], [-1, .5]],
        "W1": [[.6, -.3], [-.4, .8], [.5, .4], [-.7, .6]],
        "b1": [.15, -.05], "gamma": [1.1, .7], "beta": [.1, -.2],
        "W2": [[.45, -.25, .8, -.5], [-.3, .65, .2, .4]],
        "b2": [0, .15, -.05, .1],
    }
    return {k: torch.tensor(v, dtype=DTYPE) for k, v in values.items()}


def batch(which="A"):
    if which == "A":
        return torch.tensor([[0, 1], [1, 1], [1, 2]]), torch.tensor([1, 2, 0])
    if which == "B":
        return torch.tensor([[0, 2], [2, 1], [2, 2]]), torch.tensor([3, 0, 1])
    raise ValueError("Choose batch A or B")


def forward(p, X, y, correction=1):
    B = len(y)
    if correction not in (0, 1) or B <= correction:
        raise ValueError("Use correction 0 or 1 and a batch larger than the correction.")
    emb = p["C"][X]
    flat = emb.flatten(1)
    z = flat @ p["W1"] + p["b1"]
    mu = z.mean(0)
    center = z - mu
    square = center.square()
    var = square.sum(0) / (B - correction)
    inv = (var + EPS).rsqrt()
    norm = center * inv
    u = norm * p["gamma"] + p["beta"]
    h = u.tanh()
    logits = h @ p["W2"] + p["b2"]
    peak = logits.max(1, keepdim=True).values
    shift = logits - peak
    counts = shift.exp()
    total = counts.sum(1, keepdim=True)
    recip = total.reciprocal()
    prob = counts * recip
    logp = prob.log()
    loss = -logp[torch.arange(B), y].mean()
    return {k: v for k, v in locals().items() if isinstance(v, torch.Tensor) and k not in ("X","y")}


@torch.no_grad()
def manual(p, X, y, correction=1):
    f = forward(p, X, y, correction)
    B = len(y)
    dzout = f["prob"].clone()
    dzout[torch.arange(B), y] -= 1
    dzout /= B
    dh = dzout @ p["W2"].T
    du = dh * (1 - f["h"].square())
    q = du * p["gamma"]
    dz = f["inv"] * (q - q.mean(0) - f["norm"] * (q * f["norm"]).sum(0) / (B-correction))
    de = (dz @ p["W1"].T).reshape_as(f["emb"])
    dC = torch.zeros_like(p["C"])
    dC.index_add_(0, X.flatten(), de.flatten(0, 1))
    grads = {"C": dC, "W1": f["flat"].T @ dz, "b1": dz.sum(0),
             "gamma": (du * f["norm"]).sum(0), "beta": du.sum(0),
             "W2": f["h"].T @ dzout, "b2": dzout.sum(0)}
    return f["loss"], grads


def oracle(p, X, y, correction=1):
    # Construct a fresh graph so repeated comparisons cannot accumulate old gradients.
    leaves = {k: v.detach().clone().requires_grad_() for k, v in p.items()}
    nodes = forward(leaves, X, y, correction)
    tensors = {**leaves, **nodes}
    derivatives = torch.autograd.grad(nodes["loss"], tuple(tensors.values()))
    return nodes["loss"].item(), dict(zip(tensors, derivatives))


def trajectory(which, correction, rate):
    p = initial()
    X, y = batch(which)
    record = {}
    for step in range(STEPS[-1] + 1):
        ref_loss, auto = oracle(p, X, y, correction)
        if step in STEPS:
            record[step] = {"loss": ref_loss,
                            "p": {k: v.tolist() for k, v in p.items()},
                            "g": {k: auto[k].tolist() for k in p}}
        if step < STEPS[-1]:
            p = {k: w - rate * auto[k] for k, w in p.items()}
    return record


def export():
    p = initial()
    data = {"torch":str(torch.__version__), "p": {k:v.tolist() for k,v in p.items()},
            "batches":{}, "cases":{}, "scalar":{}}
    for a in (-1, 1, 2):
        for b in (-1, 2, 3):
            x, w = [torch.tensor(float(v), dtype=DTYPE, requires_grad=True) for v in (a, b)]
            prod = x*w
            q = prod+x
            loss = q.square()
            ds = torch.autograd.grad(loss,(loss,q,prod,x,w))
            data["scalar"][f"{a}/{b}"] = dict(zip(("L","q","u","a","b"), [d.item() for d in ds]))
    for name in ("A","B"):
        X,y = batch(name)
        data["batches"][name] = [X.tolist(),y.tolist()]
        for correction in (0,1):
            _, auto = oracle(p,X,y,correction)
            data["cases"][f"{name}/{correction}"] = {
                "g": {k:v.tolist() for k,v in auto.items()},
                "training": {str(rate):trajectory(name,correction,rate) for rate in RATES},
            }
    out = Path(__file__).with_name("backward-reference.js")
    out.write_text("const BackwardReference = "+json.dumps(data,separators=(",",":"))+";\n",encoding="utf8")


def train_names(path):
    from bigram_lab import split_names
    from context_lab import dataset
    train, dev, _ = split_names(Path(path).read_text(encoding="utf8").splitlines())
    X, y = dataset(train, 3)
    Xd, yd = dataset(dev, 3)
    rng = torch.Generator().manual_seed(42)
    def rand(*shape):
        return torch.randn(shape, generator=rng, dtype=DTYPE)
    p = {"C":rand(27,4),"W1":rand(12,32)/12**.5,"b1":torch.zeros(32,dtype=DTYPE),
         "gamma":torch.ones(32,dtype=DTYPE),"beta":torch.zeros(32,dtype=DTYPE),
         "W2":rand(32,27)*.1,"b2":torch.zeros(27,dtype=DTYPE)}
    for step in range(500):
        ix = torch.randint(len(y),(64,),generator=rng)
        loss, grads = manual(p,X[ix],y[ix],1)
        if step == 0:
            _, auto = oracle(p,X[ix],y[ix],1)
            for k in p:
                torch.testing.assert_close(grads[k],auto[k],atol=1e-10,rtol=1e-8)
        p = {k:w-.1*grads[k] for k,w in p.items()}
    def pre(x):
        return p["C"][x].flatten(1) @ p["W1"] + p["b1"]
    # Freeze statistics from training contexts before evaluating held-out names.
    z = pre(X)
    h = (((pre(Xd)-z.mean(0)) * (z.var(0,correction=1)+EPS).rsqrt()) * p["gamma"]+p["beta"]).tanh()
    print("Manual training: held-out validation NLL", F.cross_entropy(h@p["W2"]+p["b2"],yd).item())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--export",action="store_true")
    parser.add_argument("--names")
    args = parser.parse_args()
    torch.set_num_threads(1)
    p, (X,y) = initial(), batch()
    loss, g = manual(p,X,y)
    _, ref = oracle(p,X,y)
    for k in p:
        print(k,"max absolute error", (g[k]-ref[k]).abs().max().item())
        torch.testing.assert_close(g[k],ref[k],atol=1e-10,rtol=1e-8)
    if args.export:
        export()
    if args.names:
        train_names(args.names)
