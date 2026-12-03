# Build a probability row with a layer

Raise one character's score and watch softmax redistribute probability.

## Turn the next-character question into a training task

Lesson 1 gave us an input, a target, and a loss. We have all three again. For a pair such as `em`, store the index of `e` as input and the index of `m` as target. We want 27 output scores, one per possible next character. The index of `e` is 5. This is an address. It says nothing about how much larger one letter is than another.

Represent the input by a length-27 vector with a one at the letter's index and zeros elsewhere. This is a **one-hot encoding**. Multiply it by a weight matrix \(W\) with 27 rows and 27 columns. Multiplying by zero drops each inactive row, leaving one entire row of scores.

\[
\mathbf{x}=\operatorname{onehot}(i),\qquad \mathbf{z}=\mathbf{x}W=W_{i,:}
\]

## Turn raw scores into probabilities

A score \(z_j\) might be negative, and the scores need not sum to one. **Softmax** turns each score into a positive weight and normalizes the row. For numerical stability, subtract the largest score \(m\) before taking exponentials. This divides numerator and denominator by the same factor and preserves the result.

\[
p_j=\frac{\exp(z_j-m)}{\sum_k\exp(z_k-m)},\qquad m=\max_k z_k
\]

When all scores are zero, every character receives \(1/27\). Raise one score to \(\log 2\) and keep the rest at zero. That character's relative weight is now two, the total is \(26+2=28\), and its probability is \(2/28\). Predict how changing a weight in row `e` should affect row `m`, then switch between the rows in the lab.

@lab From a weight to a probability

## Select the weight row directly

```python
import math
from bigram_lab import alphabet, softmax

W = [[0.0] * 27 for _ in alphabet]
i, j = alphabet.index("e"), alphabet.index("m")
W[i][j] = math.log(2)
p = softmax(W[i])
print(round(p[j], 6), round(sum(p), 6))  # 0.071429 1.0
```

Each iteration inside the outer square brackets creates an independent row. The expression `W[i]` returns the 27 scores in one operation. For a batch in PyTorch, `F.one_hot(xs, num_classes=27).float()` has one row per pair and 27 columns. Conversion to floating point allows multiplication with the weights. Indexing with `W[xs]` selects exactly the same rows directly.

A matrix of 729 weights can represent any strictly positive probability row by setting its scores to the logarithms of those probabilities.

## Rebuild a count row from its scores

Take the toy `a` row and add one to every cell. The end now has mass four, `v` has two, and each other symbol has one. Put the logarithm of each mass into the corresponding weight. Inside softmax, exponentiation undoes the logarithm and the denominator adds the masses. The layer now reproduces the smoothed count row without a training step.

\[
s_j=\ln(N_{ij}+\alpha),\quad \allowbreak
\operatorname{softmax}(s)_j=\frac{N_{ij}+\alpha}{n_i+27\alpha}.
\]

Raise every score by one and then by a thousand. The baseline moves but the gaps remain the same. The common shift cancels in probabilities. The odds between two letters depend on the score difference, \(p_j/p_k=\exp(s_j-s_k)\). Distinct weight matrices can therefore describe identical predictions. [Derivation of softmax regression](https://d2l.ai/chapter_linear-classification/softmax-regression.html)

## Stress-test softmax with large scores

Subtracting the highest score keeps every exponent nonpositive. There is one arbitrary offset for each of 27 rows, so \(27\times26=702\) independent differences can describe the probabilities parameterized by 729 weights. The program tests the predicted probabilities cell by cell.

@motion

```python
from math import exp, isclose, log

masses = [4, 2] + [1] * 25
for shift in (0, 1, 1000):
    scores = [log(m) + shift for m in masses]
    peak = max(scores)
    weights = [exp(s - peak) for s in scores]
    probs = [w / sum(weights) for w in weights]
    assert all(isclose(p, m / sum(masses)) for p, m in zip(probs, masses))
    print(shift, round(probs[0] / probs[1], 6))
```

Raise just one character’s weight in the interactive lab. Its probability grows and the other probabilities shrink because they share the denominator. Compare that with shifting the entire row by a constant.

## Check your understanding

What does multiplying a one-hot row by the weight matrix return?

1. The sum of all rows
2. The last column
3. The row for the active character

<details>
<summary>Reveal the answer and reasoning</summary>

**The row for the active character**. The coefficient for that row is one and every other coefficient is zero.

</details>

## How do we score a target whose probability nearly disappears?

Suppose three character scores are 1,000, zero and minus 1,000, and the third character occurs. We need a large finite cost for a confident mistake. Computing softmax and then taking the log of the target probability can fail: even after subtracting the maximum, \(e^{-2000}\) rounds to zero. Compute the cost directly in log space. Set \(m=\max_j s_j\), sum the shifted exponentials and add the gap between the peak and the target score \(s_y\).

\[
-\ln p_y=(m-s_y)\allowbreak+\ln\sum_j e^{s_j-m}.
\]

In this example the gap is 2,000 and the shifted exponentials sum to about one. We obtain a finite loss even when the probability itself is too small to represent. This matters when a language model scores a very surprising character, particularly in limited precision. [Blanchard, Higham and Higham’s numerical analysis](https://webhomes.maths.ed.ac.uk/~dhigham/Publications/P149.pdf)

## First place can be correct while confidence is wrong

Divide each score by a positive temperature \(T\). Rankings stay fixed, while lowering the temperature widens the gaps and raising it narrows them. We used this earlier to change sample diversity. Here we freeze the predictor and ask which temperature gives the smallest log loss on observed validation characters. Top-one accuracy can be identical even when the loss differs.

Guo and colleagues studied single-temperature confidence calibration for classifiers. We apply the rescaling principle to a count-derived model whose probabilities we can inspect directly. Log loss evaluates overall probabilistic predictions. For a calibration diagnostic, group top predictions by similar confidence and compare their mean confidence with their fraction correct, recording the number of cases in each group. [Original temperature-scaling study](https://proceedings.mlr.press/v70/guo17a.html)

```python
from math import exp, log
from pathlib import Path
from bigram_lab import counts, neural_nll, probabilities, split_names

def target_loss(scores, target):
    peak = max(scores)
    return log(sum(exp(s - peak) for s in scores)) + (peak - scores[target])

assert target_loss([1000, 0, -1000], 2) == 2000.0
words = Path("names.txt").read_text(encoding="utf-8").splitlines()
train, dev, _ = map(counts, split_names(words))
scores = [[log(p) for p in probabilities(row, 1)] for row in train]
for temperature in (0.7, 0.9, 1.0, 1.1, 1.4):
    scaled = [[v / temperature for v in row] for row in scores]
    print(temperature, round(neural_nll(scaled, dev), 5))
```

Validation loss is 2.52699 at temperature 0.7, 2.45707 at 1 and 2.50470 at 1.4. The original temperature wins among the five tried. Calibration is an empirical choice, and a well-scaled predictor may gain nothing from another adjustment. When repeating this with neural weights, fit them first and keep them fixed during temperature selection.

How can those weights move from zero using only the names? In [article 8](../fit/) you'll run a training step and measure the difference from the count table.
