# What does a confident mistake cost?

Turn scores into probabilities and calculate the observed character’s loss stably.

<h2 id="worked-example">How expensive is confidence in the wrong letter?</h2>

Imagine three containers holding the probability assigned to a, b and c. Find the container for the letter that really followed the prefix. If its share drops from 0.5 to 0.01, the model must explain an event it considered very rare. Log loss measures that surprise.

@photo Three glass vessels with different contents and a pointer at one of them. | The fills stand for probability mass. The observed target selects which container contributes to its loss.

Separate two questions. Which letter ranks first? How much probability went to the observed letter? Two models can choose the same top letter and tie on accuracy, yet receive very different losses when one leaves almost no mass on the true outcome. Step through the three probabilities to see the size of a confidently wrong prediction.

@motion

## Why is the largest score insufficient?

Temporarily use just three targets, `a`, `b` and `c`, with scores 2, 1 and 0. Suppose the observed target is `b`. Exponentiate each score and divide by the sum of the exponentials. The correct character gets probability about 0.245 and loss about 1.408. Target `a` would cost about 0.408 under those same scores. Confidence placed on another character has a measurable price.

\[
p_j=\frac{\exp(z_j-m)}{\sum_r\exp(z_r-m)},\qquad m=\max_r z_r
\]
\[
\ell=-\log p_y
\]

## Add a thousand to all three scores

Move only the score of `b` first and watch the bars. Then add 1,000 to all three scores. Their differences are unchanged, so the distribution stays fixed. Yet directly exponentiating a very large score overflows the numeric range. The lab displays that direct calculation alongside the stable result. Subtracting the largest score makes the largest exponential exactly one.

@lab Scores and surprise


## Compute a loss of one thousand without taking a log of zero

Use class scores 0 and −1000 with the second class as target. Even after shifting scores, a computer may round the tiny target probability to zero. Taking its logarithm would fail. Compute the loss directly from the scores instead.

\[\ell=(m-z_y)+\log\sum_j e^{z_j-m},\qquad m=\max_j z_j\]

```python
from math import exp, log, isclose

def loss(scores, target):
    peak = max(scores)
    return (peak - scores[target]) + log(sum(exp(z - peak) for z in scores))

assert isclose(loss([0, -1000], 1), 1000.0)
assert isclose(loss([7, 7, 7, 7], 2), log(4))
print(round(loss([2, 1, 0], 1), 3))  # 1.408
```

The first term is a thousand. The second term is extremely close to zero. Subtract before adding the small term. This arithmetic is helpful even at limited precision. Another diagnostic is the equal-score case: any target among four equally scored classes must cost ln(4).

Compare the calculation with the PyTorch references for [CrossEntropyLoss](https://docs.pytorch.org/docs/stable/generated/torch.nn.modules.loss.CrossEntropyLoss.html) and [logsumexp](https://docs.pytorch.org/docs/stable/generated/torch.logsumexp.html).

**Check your understanding** · The observed target gets probability 0.25 on each of two steps. Is the mean loss twice the first step's loss?

<details><summary>Read the reasoning</summary>

The sum doubles; the mean stays at −ln(0.25). This is why comparisons across datasets of different sizes use the number of transitions in the denominator.

</details>

## Compare two classifiers tied on accuracy

Half of four observed targets belong to the first class. Both classifiers always pick that class, but one assigns it probability 0.6 and the other 0.99. Count correct answers, then measure mean loss.

```python
from math import log

targets = [0, 1, 0, 1]
for p_first in (.6, .99):
    guesses = [p_first, 1 - p_first]
    hits = sum(y == 0 for y in targets)
    mean_loss = -sum(log(guesses[y]) for y in targets) / len(targets)
    print(hits / len(targets), round(mean_loss, 3))
```

Both achieve 50% accuracy. Mean loss is 0.714 for the first and 2.308 for the second. Excess confidence on the two errors accounts for the gap. When inspecting a language model, look at loss alongside candidate ranks.

## Compute loss from raw scores

```python
import torch
import torch.nn.functional as F

z = torch.tensor([[2., 1., 0.]])
y = torch.tensor([1])
print(round(F.cross_entropy(z, y).item(), 3))         # 1.408
print(round(F.cross_entropy(z + 1000, y).item(), 3))  # 1.408
```

The function `cross_entropy` takes a row of scores for each example and an integer target index. It computes a stable log-sum-exp, subtracts the target score and averages the batch. Passing probabilities after a softmax makes it interpret those probabilities as new scores and changes the calculation. Equal scores in the full model give a starting reference of log 27, about 3.296 nats per character.

Small output weights usually start the scores close together. An initialization with widely separated scores can incur much higher loss before learning anything. Next, [turn this number into an update](/articles/character-context/updates/).
