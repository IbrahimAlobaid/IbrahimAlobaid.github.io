# What does a surprising letter cost?

Type a name and see how each transition contributes to its loss.

## What probability did the model assign to a name?

During generation we sampled a character from the model. Now supply a known name and record the probability assigned to **the character that actually appeared**. To score `emma` in the small dataset, follow its five transitions, including the stop. Their probabilities are \(2/3,1/2,1/2,1/2,3/4\). Each step is conditioned on its predecessor, so multiply the probabilities to get the likelihood of the sequence.

\[
P(\mathtt{emma.}\mid\mathtt{.})\allowbreak=\frac23\cdot\frac12\cdot\frac12\cdot\frac12\cdot\frac34=\frac1{16}
\]

## Measure the surprise per transition

Multiplying many small numbers gives a very small result and makes different lengths hard to compare. The logarithm turns products into sums. The minus sign makes a less probable observation more surprising. Divide by the number of transitions \(T\), including the stop. With the natural logarithm, the unit of loss is nats per transition.

\[
\mathrm{NLL}_{\mathrm{mean}}\allowbreak=-\frac{1}{T}\sum_{t=1}^{T}\log P(x_t\mid x_{t-1})
\]

For this name, mean loss is \(\log(16)/5\approx0.555\). A model that assigns equal probability to all 27 symbols loses \(\log(27)\approx3.296\) per transition. The count model fitted to the full dataset scores about 2.45 on those same records. To measure generalization we will score held-out names.

@lab Score a name

## Find the transition we never saw

Try `eva` in the small dataset. We saw `e`, but never `v` after it. The name now has probability zero and that transition incurs infinite loss. This differs from asking for the distribution of a character that never appeared as a context, whose entire row has a zero denominator. Use the table to find where the problem occurs.

```python
from bigram_lab import counts, mean_nll, toy

model = counts(toy)
print(round(mean_nll(model, counts(["emma"])), 3))  # 0.555
print(mean_nll(model, counts(["eva"])))             # inf
```

The call `counts(["emma"])` counts transitions in the name being scored, while `model` stores training counts. Keep evaluation names out of the training counts. When scoring many names, divide total surprise across **all transitions** by the total number of transitions. Weighting a short name and a long one equally defines a different average.

## Compare two names one letter apart

Score `ema` and `emma` with the three-name model. The first path costs \( -\ln(1/8)\) over four transitions. The second adds a half-probability `mm` loop, so it costs \( -\ln(1/16)\) over five transitions. The animation accumulates the second bill, including the final return to the boundary.

What should a summary over both names measure? For the surprise of a typical transition, give every transition a vote and divide the total bill by nine. For a name chosen uniformly followed by a random transition within it, average within each name first. Write down both expressions before running the example. This arithmetic exercise uses the known toy model. Estimating generalization requires reserved names.

## Read perplexity in familiar units

Natural logs measure loss in nats per transition. Exponentiating the mean gives perplexity, \(\mathrm{PPL}=\exp(\bar L)\). Uniform predictions over 27 symbols give perplexity 27. A perplexity of five has the same average cost as choosing among five equally likely outcomes, even if every actual distribution is skewed. Compare models with identical tokenization, boundary treatment and evaluation data. [Language model evaluation and perplexity](https://web.stanford.edu/~jurafsky/slp3/3.pdf)

@motion

```python
from math import exp, fsum, log

paths = [(2/3, 1/2, 1/2, 3/4), (2/3, 1/2, 1/2, 1/2, 3/4)]
bills = [-fsum(log(p) for p in path) for path in paths]
by_pair = fsum(bills) / sum(map(len, paths))
by_name = fsum(b / len(path) for b, path in zip(bills, paths)) / len(paths)
print(round(by_pair, 5), round(by_name, 5), round(exp(by_pair), 5))
```

Over a long path the product may fall below the smallest representable number. Add log probabilities as the program does. An observed event assigned zero probability has infinite loss. The next part addresses how those zeros arise.

## Check your understanding

Which probability for the observed character gives the smaller loss?

1. 0.8
2. 0.2
3. They give the same loss

<details>
<summary>Reveal the answer and reasoning</summary>

**0.8**. Negative log probability decreases as probability approaches one.

</details>

## Is the gain spread across names or driven by a few records?

Give two models the same validation names. One ignores the preceding letter and uses pooled target frequencies. The other uses the preceding letter. Give each add-one smoothing. For each name record the difference in their total losses and its transition count. A positive difference favors the bigram. A long name can save the model considerable loss while a short one costs it some. The question here concerns a typical transition across the corpus.

Because both systems predicted the same names, keep their mistakes paired. Draw a sample of names **with replacement**, the same size as the original. Each drawn name brings both predictions and all of its transitions. Sum the gains, divide by the number of transitions in that draw, and repeat 1,000 times. Keeping letters together preserves within-name dependence. Treating them as independent could make an interval look overly precise. All records with the same spelling stay in one group.

## Estimate an interval for the difference

This is a paired bootstrap. Philipp Koehn applied the principle to translation systems evaluated on the same sentences. Here the sampling unit is a spelling group and the statistic is the difference in loss per transition. The calculation assumes that spelling groups are reasonable resampling units. Data clustered by family or source might require a larger unit. [Koehn’s original evaluation study](https://aclanthology.org/W04-3250/)

```python
from math import log
from pathlib import Path
from random import Random
from bigram_lab import alphabet, counts, pairs, probabilities, split_names

words = Path("names.txt").read_text(encoding="utf-8").splitlines()
train, dev, _ = split_names(words)
table = counts(train)
base = probabilities([sum(column) for column in zip(*table)], 1)
model = [probabilities(row, 1) for row in table]
groups = {}
for word in dev:
    gain = 0.0
    for left, right in pairs(word):
        i, j = alphabet.index(left), alphabet.index(right)
        gain += log(model[i][j] / base[j])
    old_gain, old_length = groups.get(word, (0.0, 0))
    groups[word] = (old_gain + gain, old_length + len(word) + 1)

def per_transition(sample):
    return sum(g for g, n in sample) / sum(n for g, n in sample)

units = list(groups.values())
rng = Random(17)
samples = sorted(per_transition(rng.choices(units, k=len(units))) for _ in range(1000))
print(round(per_transition(units), 5), [round(samples[i], 5) for i in (24, 974)])
```

The measured saving is 0.36932 nats per transition. Taking ranks 25 and 975 out of 1,000 gives an approximate percentile interval of 0.35997 to 0.37914. This measures variation across validation names for the two fixed, fitted models. Retraining on new corpora or switching to a different naming population changes the sources of uncertainty. Part six uses validation for smoothing choices and reserves test for a final measurement.

In [article 6](../smooth/) we'll reserve some probability for events we haven't seen.
