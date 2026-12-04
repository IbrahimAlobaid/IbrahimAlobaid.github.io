# Before the first update

Calculate the loss of a uniform guess, then change the scale of the output scores.

<h2 id="worked-example">Has the network earned its first confident guess?</h2>

Imagine asking the name model to distribute a hundred confidence points before it has updated a single weight. A random initialization can put nearly all the points on one character. If another character appears, that first confident guess is expensive. We can measure its cost on the very first batch.

@photo A brass balance with four pans carrying different loads. | Each pan stands for one probability. The observed target determines which share contributes to the loss.

Keep c as the target in the animation. Adding the same constant to all scores preserves their probabilities. Multiplying the scores by a positive scale changes the gaps. See how much the target costs even though the ranking at scales one and four is identical.

@motion

## Inspect the network before it learns

At the end of lesson 3, the name model read three characters and produced a distribution for the next one. Rewind to the moment before the first update. The inputs and targets are ready, but the weights have learned nothing. What loss would you expect if we spread probability evenly over 26 letters and the boundary?

\[
p_y=\frac{1}{27},\qquad \ell=-\ln p_y=\ln 27\approx3.296
\]

Surprise here uses the natural logarithm. This value is a reference for uniform predictions. A model assigning more probability to the observed character pays a smaller loss. At initialization our question is whether random scores have already put most of the probability on a wrong answer.

## Scale the output while keeping the target fixed

To make the change visible, use four output letters. Take `[1, 0, −1, 0]` as the scores produced by a fixed weight direction, and let `c` be the observed character. With scale zero all four scores tie. Raise the scale to 4, then switch the target to `a`. Changing the target leaves the distribution intact yet changes the measured loss dramatically.

@lab Confidence at initialization

## Separate the ranking from confidence

Imagine the same four scores for four observations, each with a different target. Positive rescaling preserves the top-ranked class and its accuracy. Compute mean loss over all four targets so a lucky choice of target cannot make the initialization look better.

```python
from math import exp, log
from statistics import mean

for scale in (0, 1, 4):
    scores = [scale, 0, -scale, 0]
    peak = max(scores)
    log_total = peak + log(sum(exp(s - peak) for s in scores))
    print(scale, round(mean(log_total - s for s in scores), 3))
```

At scale zero the cost is ln(4). Spreading these scores increases mean loss in this example. If the character frequencies are unequal, a second useful reference is a predictor that always returns their frequencies estimated on training data alone.

## Which gradient disappears with zero output weights?

Build a one-input network with one hidden activation and two output classes. Start the two output weights at zero. On the first backward pass the classifier can start separating the classes, while the gradient flowing back into the hidden value is zero because its path crosses the zero weights.

```python
import torch
import torch.nn.functional as F

h = torch.tensor([[0.6]], requires_grad=True)
w = torch.zeros(1, 2, requires_grad=True)
for step in range(2):
    loss = F.cross_entropy(h @ w, torch.tensor([1]))
    dh, dw = torch.autograd.grad(loss, (h, w))
    print(step, round(dh.item(), 4), dw.tolist())
    with torch.no_grad():
        w -= 0.2 * dw
```

On the next step that path opens. Small nonzero output weights offer a way to start near a uniform distribution while sending a learning signal into earlier layers on the first pass.

The loss takes raw scores and target indices. [PyTorch cross-entropy reference](https://docs.pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html)

**Check your understanding** · Would adding 100 to every score repair an overconfident prediction?

<details><summary>Read the reasoning</summary>

The score gaps are fixed. Normalization cancels the common exponential factor. Changing the shares requires changing the gaps.

</details>

## Reproduce the calculation in Python

```python
import torch
import torch.nn.functional as F

direction = torch.tensor([[1., 0., -1., 0.]])
target = torch.tensor([2])  # a=0, b=1, c=2, d=3
for scale in (0, 1, 4):
    scores = scale * direction
    print(scale, round(F.cross_entropy(scores, target).item(), 3))
```

Each row represents an example. The loss function reads raw scores and a target index. In a larger network, small final weights and zero output bias start the scores close together. Distinct hidden weights break symmetry: identically initialized units receiving identical signals keep learning the same feature. Setting the whole output matrix to zero also blocks the loss signal to the previous layer on the first backward pass. In [the next article](/articles/batch-normalization/saturation/) we will trace that signal through a single neuron.
