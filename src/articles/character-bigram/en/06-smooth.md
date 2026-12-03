# Give rare transitions a chance

Adjust smoothing and compare training loss with loss on held-out names.

## Give every cell a small head start

The small dataset never contained `ev`. Three names give little reason to declare the pair impossible. Add a pseudocount \(\alpha\) to **every cell** before normalizing its row. This is additive smoothing. With \(V=27\) possible outcomes, the denominator increases by \(27\alpha\).

\[
P_\alpha(j\mid i)=\frac{N_{ij}+\alpha}{\sum_k N_{ik}+V\alpha}
\]

Row `e` contains two observations. At \(\alpha=1\), the probability of `v` after `e` becomes \(1/29\), and the probability of `m` becomes \(2/29\). Reserving mass for unseen events reduces the share available to observed ones. For a completely unobserved row, positive smoothing gives a uniform distribution.

## Choose the smoothing strength on other names

Picking the best setting on training data alone rewards a model for the observations it already counted. With a fixed seed, split the unique spellings into approximately 80% training, 10% validation, and 10% test. All records for a repeated spelling stay in the same split, so the record percentages can differ slightly. Fit counts to training records alone.

@lab Compare smoothing strengths

Try zero, then \(0.1\), \(1\), and a large value. A better training score need not improve validation loss. Choose a value using validation, then reveal the test score to estimate its performance on reserved names. Use validation for further exploration. Repeatedly choosing settings from test results compromises their independence.

## Reproduce the measurement in Python

Download the names file and the Python lab using the links at the top of this article. Place them next to your examples. The function `split_names` separates the names before making any pairs. The function `counts` preserves record frequencies. Pass training counts first and validation counts second.

```python
from pathlib import Path
from bigram_lab import counts, mean_nll, split_names

words = Path("names.txt").read_text(encoding="utf8").splitlines()
train, dev, test = map(counts, split_names(words))
for alpha in [0, 0.1, 1, 10]:
    print(alpha, mean_nll(train, dev, alpha))
```

When \(\alpha\) is very large, pseudocounts dominate and each row approaches the uniform distribution. This completes the counting approach. We obtained probabilities by dividing two numbers.

## How much trust should a rare row receive?

Imagine combining two opinions. One gives the proportions in your ledger, the other gives every character an equal chance. For a row of \(n>0\) observations, additive smoothing is exactly the following mixture

\[
P_\alpha(j\mid i)=\frac{n}{n+27\alpha}\,\hat p_j\allowbreak
+\frac{27\alpha}{n+27\alpha}\,\frac{1}{27}.
\]

With add-one smoothing, two observations give the empirical opinion a weight of just \(2/29\). Two hundred observations give it \(200/227\). Increase the sample size in the animation and predict which opinion will dominate. A single smoothing setting therefore affects rare and common contexts differently.

## A reproducible comparison on the names file

We split the provided spellings with seed 42. For alpha 0, 0.1, 1 and 10 respectively, the validation losses per transition were infinity, 2.45732, 2.45707 and 2.46608. At least one held-out transition was absent from training. One is the best of these settings on this split, with a small margin over 0.1. A new corpus or training size calls for a new measurement. Chen and Goodman studied smoothing methods empirically across different corpora and training sizes. [Original smoothing study](https://aclanthology.org/P96-1041/)

@motion

```python
from math import isclose

for total, hits in [(2, 1), (20, 10), (200, 100)]:
    empirical_weight = total / (total + 27)
    mixture = empirical_weight * hits / total + (1 - empirical_weight) / 27
    direct = (hits + 1) / (total + 27)
    assert isclose(mixture, direct)
    print(total, round(empirical_weight, 4), round(mixture, 4))
```

Freeze your chosen alpha before revealing test loss in the lab. Picking alpha again after every reveal turns the test set into part of the selection process.

## Check your understanding

Which split should guide the choice of smoothing strength?

1. Final test
2. Validation
3. Generated names

<details>
<summary>Reveal the answer and reasoning</summary>

**Validation**. Fit counts on training, choose settings on validation, and report the final test result.

</details>

## Where should a rare long context borrow evidence?

In the `anna`, `anne` and `lena` ledger we observed only two targets after `nn`. A request for a target after `zn` finds no page at all. But the final `n` has its own evidence across all three names. Lend some of that shorter-context evidence to the two-character row. Since the donor is a complete distribution, each target can receive mass in proportion to its frequency after `n`.

Let \(C(h,j)\) count target \(j\) after history \(h\), and let \(n_h\) be the row total. First fit a one-character distribution \(P_1\) to **training** with add-one smoothing. Give that distribution the weight of \(\tau>0\) observations. In the formula \(b\) is the last letter of \(h\).

\[
P_2(j\mid h)\allowbreak=\frac{C(h,j)+\tau P_1(j\mid b)}{n_h+\tau}.
\]

A well-supported row is influenced little by the shorter context. An empty row inherits it completely. The added mass totals \(\tau\); adding that amount separately to every cell would give \(27\tau\). This mixture can be interpreted through a Dirichlet prior centered on the shorter distribution. MacKay and Peto developed a more general hierarchical model. In our experiment we select the strength on validation. [MacKay and Peto’s hierarchical language model](https://www.cs.toronto.edu/pub/gh/MacKay%2BPeto-1995.pdf)

## Two cases that catch an implementation error

In the small ledger `a` occurs once in two targets after `nn`, while the smoothed shorter `n` row assigns it \(3/32\). At \(\tau=1\) the prediction should lie between these values. Raising the strength to 20 should pull it toward the shorter row. The unseen `zn` should give exactly the same answer at both strengths. Also check that every row sums to one.

```python
from math import isclose
from bigram_lab import (
    alphabet, context_counts, counts, probabilities, trigram_probability,
)

train = ["anna", "anne", "lena"]
rows = context_counts(train)
shorter = [probabilities(row, 1) for row in counts(train)]
for history in ("nn", "zn"):
    for strength in (1, 20):
        probs = [trigram_probability(history, c, rows, shorter, strength)
                 for c in alphabet]
        assert isclose(sum(probs), 1.0)
        print(history, strength, round(probs[alphabet.index("a")], 5))
    if history not in rows:
        assert all(isclose(a, b) for a, b in zip(probs, shorter[alphabet.index(history[-1])]))
```

After `nn` the program gives 0.36458 and 0.13068. After `zn` it gives 0.09375 both times. Try indexing the shorter distribution by the first history letter: the missing-row check exposes the orientation error. The capstone compares this borrowing rule with adding an equal mass to every character.

In [article 7](../logits/) we'll produce those same kinds of distributions with a layer of trainable weights.
