# Train the neural bigram

Update the weights, compare learned probabilities with counts, then sample the network.

## Start with a prediction you can calculate by hand

Initialize every weight to zero. Each row assigns probability \(1/27\) to each character, giving data loss of about 3.296. We'll reuse the training loop from lesson 1, this time measuring error through the probability of the observed character. The lab fits the same training split used in the smoothing article, allowing a fair comparison with counts.

For one pair whose target is \(y\), the derivative of its loss with respect to score \(z_j\) is its probability minus an indicator for the correct character. Subtract one at the target and zero elsewhere. Moving the weights opposite the gradient raises the target score and lowers its competitors.

\[
\frac{\partial\ell}{\partial z_j}=p_j-\mathbf{1}_{j=y}
\]

## Add contributions before updating weights

The same pair can occur many times. Multiply its contribution by its count to obtain the same full-batch gradient as processing each copy separately. Write \(n_i\) for the number of occurrences of context \(i\), and \(T\) for the total number of training transitions.

\[
\frac{\partial L}{\partial W_{ij}}=\frac{n_i p_{ij}-N_{ij}}{T}
\]

Watch the network's probability of starting with `a` alongside the empirical frequency. Take one step and then several. Change the learning rate and compare from the same initialization. You can also sample from the **current weights** and compare training and validation losses. A single sample gives little evidence about learning quality.

@lab Train and compare

## Connect the experiment to automatic differentiation

```python
from bigram_lab import counts, neural_nll, toy, train_step

N = counts(toy)
W = [[0.0] * 27 for _ in range(27)]
before = neural_nll(W, N)
for step in range(50):
    train_step(W, N, rate=5)
print(neural_nll(W, N) < before)  # True
```

The regularization control adds \(\lambda\,\operatorname{mean}(W^2)\) to the mean data loss. Smaller weights favor less extreme predictions. Regularization and smoothing both discourage excessive confidence, but they are different objectives and need not produce the same row. The lab displays the data loss and penalty separately so you can inspect both.

With PyTorch, `backward()` computes the derivatives. The function `cross_entropy` accepts raw scores and integer target indices, and computes negative log probability in a numerically stable way. This example uses the three small names so the calculation is easy to trace.

```python
import torch
import torch.nn.functional as F
from bigram_lab import alphabet, pairs, toy

batch = [pair for name in toy for pair in pairs(name)]
xs = torch.tensor([alphabet.index(a) for a, b in batch])
ys = torch.tensor([alphabet.index(b) for a, b in batch])
W = torch.zeros(27, 27, requires_grad=True)
for _ in range(25):
    W.grad = None
    loss = F.cross_entropy(W[xs], ys) + 0.01 * W.square().mean()
    loss.backward()
    with torch.no_grad():
        W -= 5 * W.grad
print(loss.item())
```

## What did the network learn?

Without regularization the empirical count proportions minimize training loss in each observed row. Softmax gives positive probabilities at finite weights and can approach zero on absent transitions. Both methods still remember exactly one previous character, even though they learn differently. To try a longer context, start each name with two boundaries and use the last two characters to predict the third. The number of contexts increases from 27 to \(27^2\). Evaluate both models on the same validation names to see whether extra context offsets the smaller amount of evidence per row.

## Check one derivative before training the matrix

The three toy names contain 14 transitions. The `e` row has two observations and `m` follows it once. At zero weights the model expects \(2/27\) occurrences of `em`. Expected minus observed gives the gradient’s sign. Dividing by 14 accounts for averaging the loss across all transitions.

\[
\frac{\partial L}{\partial W_{em}}=\frac{2/27-1}{14}\allowbreak\approx-0.06614.
\]

A negative gradient means increasing this weight a little improves the loss. For an independent check, freeze the other weights, measure loss after a small positive and negative displacement, then divide their difference by the distance between the two settings. Do this before tuning the learning rate. A wrong sign or averaging denominator can look like a badly chosen rate in a training curve. PyTorch’s cross entropy takes raw scores. [PyTorch input and target conventions](https://docs.pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html)

## How quickly do the weights approach the count table?

Restart on the full training split with zero weights, full batches, learning rate 10 and zero penalty. At updates 0, 50, 100 and 500, validation loss was 3.29584, 2.61075, 2.53951 and 2.47175. Trace both curves in the animation, then compare the last value with the add-one count baseline in part six. A common context produces a larger update because its observations contribute more to the mean gradient.

@motion

```python
from math import isclose
from bigram_lab import alphabet, counts, neural_nll, size, toy

weights = [[0.0] * size for _ in alphabet]
obs = counts(toy)
i, j = alphabet.index("e"), alphabet.index("m")
h = 1e-5
weights[i][j] = h
above = neural_nll(weights, obs)
weights[i][j] = -h
below = neural_nll(weights, obs)
measured = (above - below) / (2 * h)
expected = (sum(obs[i]) / size - obs[i][j]) / sum(map(sum, obs))
print(round(measured, 7), round(expected, 7))
assert isclose(measured, expected, abs_tol=1e-8)
```

For a follow-up, share information across contexts through a learned character representation and keep the current model as a baseline. Bengio and colleagues learned distributed word representations in a neural language model. You can borrow the sharing principle for characters and measure the effect on the same held-out names. [Bengio and colleagues’ original paper](https://www.jmlr.org/papers/v3/bengio03a.html)

## A final experiment on held-out names

Did the previous character earn its place? Pool the columns of the training table to obtain a baseline that uses only the overall frequency of the next character. Give both count models the same smoothing and score them on exactly the same validation transitions. The program also prints four neural training checkpoints and four samples from the final weights.

```python
from pathlib import Path
from random import Random
from bigram_lab import (
    alphabet, counts, generate, mean_nll, neural_nll,
    size, softmax, split_names, train_step,
)

names = Path("names.txt").read_text(encoding="utf-8").splitlines()
train, dev, _ = map(counts, split_names(names))
pooled = [sum(column) for column in zip(*train)]
print("unigram", round(mean_nll([pooled] * size, dev, alpha=1), 5))
print("bigram", round(mean_nll(train, dev, alpha=1), 5))

weights = [[0.0] * size for _ in alphabet]
for step in range(501):
    if step in (0, 50, 100, 500):
        print(step, round(neural_nll(weights, dev), 5))
    if step < 500:
        train_step(weights, train, rate=10)
rng = Random(7)
rows = [softmax(row) for row in weights]
print([generate(rows, rng) for _ in range(4)])
```

The context-free baseline scores 2.82639 nats per transition, compared with 2.45707 for the smoothed bigram. The difference of about 0.369 nats measures the value of knowing the preceding character on these names. Seed 7 yields `e`, `m`, `ka` and `k`. Their brevity illustrates why reading a few generated names and measuring thousands of held-out predictions answer different questions.

## Check your understanding

What does the network predict when every weight is zero?

1. Uniform probabilities
2. Only the boundary
3. According to name frequency

<details>
<summary>Reveal the answer and reasoning</summary>

**Uniform probabilities**. The exponential of zero is one, so all 27 softmax probabilities are equal.

</details>

## An ablation: which change improved the prediction?

The earlier chapters now let us test two explanations. How far does knowing the previous character take us? Once we retain two characters, does borrowing evidence for rare rows help? Freeze the alphabet, boundaries, spelling-group split and seed 42. Every system predicts the same targets including the end, with mean natural-log loss per transition. First vary memory length. Then hold memory length fixed and vary smoothing for the long-context rows.

Training contains 25,640 records and 182,666 transitions. Validation contains 3,196 records and 22,801 transitions. Nine validation events have an **entire two-character history** missing from training. Known histories can also have rare targets, so smoothing matters beyond those nine events. Select \(\tau\) from 1, 5, 20 and 100 using validation. Their interpolated losses are 2.24086, 2.23000, 2.22487 and 2.23322 respectively. Freeze 20 before looking at test.

| Model | What changes | Validation NLL (nats) | Perplexity |
| --- | --- | ---: | ---: |
| Unigram | Pooled character frequencies, add one | 2.82639 | 16.884 |
| Bigram | One character of memory, add one | 2.45707 | 11.671 |
| Trigram | Two characters of memory, add one | 2.24076 | 9.400 |
| Interpolated trigram | Two characters, borrowing from the shorter row | 2.22487 | 9.252 |

## Reproduce the comparison and choose a model

Most of the gain from upgrading the bigram comes from lengthening the context. At fixed context length, interpolation saves another 0.016 nats per transition. The two comparisons distinguish additional information from a better estimate given the same information. The single-character neural layer retains the same memory no matter how long it trains. Its weights can reproduce a smoothed count row by storing log probabilities. To see the penultimate letter, its input must change.

The code fits all counts to training. The same `context_loss` function scores words with each supplied predictor, so boundaries and denominators match across all four comparisons. Only the last line opens test for the previously selected model. The measurements were made for this series on [Karpathy’s names dataset](https://github.com/karpathy/makemore).

```python
from math import exp, log
from pathlib import Path
from bigram_lab import (
    alphabet, context_counts, context_loss, counts,
    probabilities, split_names, trigram_probability,
)

words = Path("names.txt").read_text(encoding="utf-8").splitlines()
train, dev, test = split_names(words, seed=42)
table = counts(train)
base = probabilities([sum(column) for column in zip(*table)], 1)
shorter = [probabilities(row, 1) for row in table]
rows = context_counts(train)
index = alphabet.index

def add_one(history, char):
    row = rows.get(history, {})
    return (row.get(char, 0) + 1) / (sum(row.values()) + len(alphabet))

def mixed(strength):
    def probability(history, char):
        return trigram_probability(history, char, rows, shorter, strength)
    return probability

strengths = (1, 5, 20, 100)
losses = {k: context_loss(dev, mixed(k)) for k in strengths}
choice = min(strengths, key=losses.get)
models = {
    "unigram": lambda h, c: base[index(c)],
    "bigram": lambda h, c: shorter[index(h[-1])][index(c)],
    "trigram+1": add_one,
    "interpolated": mixed(choice),
}
print("validation", {k: round(v, 5) for k, v in losses.items()})
for name, fn in models.items():
    loss = context_loss(dev, fn)
    print(name, round(loss, 5), round(exp(loss), 3))
print("locked test", choice, round(context_loss(test, mixed(choice)), 5))
```

The frozen choice scores **2.23323 nats per transition** on 3,197 test records and 22,679 transitions. That measures next-character prediction on this corpus. For an application that proposes names to people, evaluate that objective separately by asking readers to compare samples without seeing their model labels. A reader may prefer a rare name even when the model assigns it a higher cost.
