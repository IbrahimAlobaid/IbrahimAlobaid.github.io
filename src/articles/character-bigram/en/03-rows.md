# Turn counts into probabilities

Choose a character and read the chances of its possible successors.

## Choose a denominator that answers the question

The small dataset contains 14 pairs. To ask how often names start with `e`, count the opportunities to start a name. There were three starts, two with `e` and one with `a`. The denominator is 3. Dividing by 14 would instead give the fraction of all pairs that were `.e`.

We know the current character \(i\) and want the probability of the next character \(j\). Read the vertical bar in \(P(j\mid i)\) as “given \(i\).” Sum row \(i\) across all columns \(k\), then divide the desired cell by that total.

\[
P(j\mid i)=\frac{N_{ij}}{\sum_k N_{ik}}
\]

## Read an entire distribution

In the row for `m`, our three names have one transition to `m` and one to `a`. Each has probability one half. The row for `a` has three transitions to the dot and one to `v`. Given `a`, the probability of ending the name is \(3/4\). Select both rows in the chart and compare the bars. Switch datasets to see which proportions change.

@lab Normalize a row

## Implement normalization and check the direction

```python
from bigram_lab import alphabet, counts, toy

row = counts(toy)[alphabet.index("a")]
total = sum(row)
probs = [n / total for n in row]
print(probs[0], sum(probs))  # 0.75 1.0
```

The square brackets build a list containing each count `n` divided by `total`. For a row with observations, the probabilities must add up to one. If a character never appeared as a context, its row total is zero and the data cannot estimate its distribution. We'll handle that case with smoothing in article 6.

With PyTorch we can normalize all rows together. The option `keepdim=True` keeps their totals in a column, giving each row its own denominator. For this example add one to every count so we can divide every row safely.

```python
import torch
from bigram_lab import counts, toy

C = torch.tensor(counts(toy), dtype=torch.float64) + 1
P = C / C.sum(dim=1, keepdim=True)
print(P.shape, P.sum(1).min().item())  # (27, 27), about 1
```

The denominator has shape \((27,1)\) and broadcasts across columns. Dropping `keepdim=True` gives shape \((27,)\). Broadcasting aligns that dimension with the columns, so column \(j\) is divided by the sum of row \(j\). The code can run successfully while its rows fail the sum-to-one check.

## Why is division the best fit to the training row?

After `a` we observed three ends and one `v` in the three small names. Give the boundary probability \(p\) and the other outcome \(1-p\). The probability of the ordered observations is \(p^3(1-p)\). Taking logs turns multiplication into addition. Where should we set the dial?

\[
\ell(p)=3\ln p+\ln(1-p),\quad \allowbreak
\ell'(p)=\frac{3}{p}-\frac{1}{1-p}.
\]

Setting the derivative to zero gives \(p=3/4\). The second derivative is negative in the interior, so this is a maximum. The animation tries four settings and the program measures their losses. Raising the probability to 0.9 rewards the three ends but makes the single `v` expensive enough to outweigh the gain. This is maximum likelihood for one row. [N-grams in Speech and Language Processing](https://web.stanford.edu/~jurafsky/slp3/3.pdf)

## What does a fraction conceal?

Three out of four and 300 out of 400 give the same estimate. One more `v` moves the first to 3/5 but barely shifts the second to 300/401. Presenting the sample size alongside the probability makes that sensitivity visible. It will matter when we decide how much to smooth each row.

@motion

```python
from math import log, log1p

def loss(p):
    return -(3 * log(p) + log1p(-p)) / 4

candidates = (0.25, 0.5, 0.75, 0.9)
for p in candidates:
    print(p, round(loss(p), 5))
assert min(candidates, key=loss) == 0.75
```

To check the matrix version above, pick two rows with very different totals and verify that each output row sums to one. PyTorch matches dimensions from the trailing end when it broadcasts. [PyTorch broadcasting semantics](https://docs.pytorch.org/docs/stable/notes/broadcasting.html)

## Check your understanding

After e, m appeared three times and l once, with no other successors. What is the probability of m?

1. 1/3
2. 3/4
3. 1/4

<details>
<summary>Reveal the answer and reasoning</summary>

**3/4**. The denominator is the total of four transitions in that row.

</details>

## How much does the previous character tell us?

The lab shows one row at a time. Combining them raises a weighting question. The start context occurs 25,640 times in training and its most frequent target, `a`, has a 13.8% share. The context `q` occurs only 217 times, with `u` following about 75.6% of the time. Its most likely successor is easier to guess, yet that row contributes little to an average over all transitions.

Entropy measures expected surprise when targets are drawn from the same distribution being scored. Multiply each positive probability by its negative log probability and sum. Base-two logs give bits per transition. Conditional entropy weights each row’s entropy by the frequency of its context. The difference from the entropy of the pooled targets is called mutual information. [David MacKay’s chapter on probability, entropy and inference](https://www.inference.org.uk/mackay/itila/toc.html)

\[
H(Y\mid X)=\sum_i\frac{n_i}{N}H(P_i),\quad\allowbreak
I(X;Y)=H(Y)-H(Y\mid X).
\]

## Pool the rows, then put them back

Start from training counts. Summing their columns removes the previous character’s identity while retaining target frequencies. Measure the entropy of those pooled targets, restore the row identities, and compute the weighted average. Both measurements come from the same ledger without generating a name. The experiment includes starts and ends.

```python
from math import log2
from pathlib import Path
from bigram_lab import alphabet, counts, split_names

def entropy(row):
    n = sum(row)
    return -sum((c/n) * log2(c/n) for c in row if c)

words = Path("names.txt").read_text(encoding="utf-8").splitlines()
train, _, _ = split_names(words)
rows = counts(train)
pooled = [sum(column) for column in zip(*rows)]
total = sum(pooled)
marginal = entropy(pooled)
conditional = sum(sum(row) * entropy(row) for row in rows) / total
print(round(marginal, 4), round(conditional, 4), round(marginal - conditional, 4))
for char in (".", "q"):
    row = rows[alphabet.index(char)]
    best = max(range(len(row)), key=row.__getitem__)
    print(char, sum(row), alphabet[best], round(row[best] / sum(row), 3))
```

The output is 4.0719, 3.5398 and 0.5321. On the counted sample the previous character saves about half a bit per transition. This describes the training observations. On new names we must score the targets that actually occur, and the gain may change. Part five measures that held-out difference in nats and estimates how it varies across samples of names.

In [article 4](../sample/) we'll draw a character from a correctly normalized distribution and return to the map with it.
