# Train the network on a minibatch

Change batch size and learning rate, then see how weight updates affect loss.

<h2 id="worked-example">What does one training step actually move?</h2>

Picture the fine adjustment screw on a plotter. Measure the slope where the pen touches the curve and turn the screw a little in the downhill direction. A network has many such adjustments. It helps to distinguish the loss on the batch that moved them from the loss on the rest of the names.

@photo A precision adjustment screw and a plotting pen over a paper curve. | The slope sets the direction of correction and the learning rate scales its size.

Temporarily use one parameter w and loss (w−2)². At zero, its derivative is −4. A learning rate of one quarter moves w to 1. Measure the slope again and the next step gets smaller. If you choose a rate of 1 instead, w bounces between 0 and 4. The live lab lets you investigate step size on an actual network.

@motion

## Predict, measure loss, update

Take a window of three, read its embeddings, combine them in the hidden layer and compute a score for each target. On the backward pass the correct score receives its probability minus one, and each other score receives its probability. The signal travels through the hidden layer to the characters in the window. A character occurring twice contributes twice to the same embedding row.

\[
L_B=\frac{1}{B}\sum_{i=1}^{B}\ell_i,\qquad
\theta\leftarrow\theta-\eta\nabla_\theta L_B
\]

## Compare two runs from the same starting point

The lab trains a real network on the four names from article 1, which supply 20 transitions. Start with a full batch and take 50 updates. Record the loss over all four names, reset and try a batch of one. A small batch costs less to process but can point in a different direction from the average over all examples. Total loss can therefore rise on an individual step.

@lab The training curve

Compare learning rates from the same initialization and random stream. A small rate shortens each step, while a large rate can overshoot a low-loss region. In a larger experiment, try logarithmically spaced rates and reduce the rate towards the end of training. Even full-batch training cannot drive loss to zero here: the identical starting context has two different targets, and `mil` has two possible targets as well.


## Can one batch speak for the whole notebook?

Inspect one class score for two equally likely classes. The derivative with respect to the score for class 1 is its probability minus one when 1 is observed, or just its probability when 0 is observed. Try three class-1 targets and a single class-0 target. Some batches point against the full gradient.

```python
from itertools import combinations
from statistics import mean

targets = [1, 1, 1, 0]
gradients = [0.5 - y for y in targets]
print(gradients)                       # [-0.5, -0.5, -0.5, 0.5]
print(mean(gradients))                 # -0.25
pairs = [mean(pair) for pair in combinations(gradients, 2)]
assert mean(pairs) == mean(gradients)
print(sorted(set(pairs)))              # [-0.5, 0.0]
```

The full-batch mean is −0.25, which pushes the class-1 score up. A lone class-0 example produces +0.5 and pushes the score down. Under uniform sampling the estimate is correct on average, but one step can raise the loss across the full dataset. To compare batch sizes, start from the same weights, track processed examples and report the number of updates too.

The authors of [Dive into Deep Learning](https://d2l.ai/chapter_optimization/sgd.html) discuss stochastic gradient estimates and their computational cost.

**Check your understanding** · You have two mean gradients, one from three examples and one from nine. How do you combine them into the gradient for all twelve?

<details><summary>Read the reasoning</summary>

Multiply the means by three and nine respectively. Add and divide by twelve. A simple average would overweight the smaller group.

</details>

## Calculate the lowest loss the four names allow

Even a perfect fit to a small notebook may have positive loss because one context can have several targets. Give each row its empirical target frequencies, then weight that row's loss by its frequency. This gives the optimal training loss attainable by an unrestricted table for these contexts.

```python
from collections import Counter, defaultdict
from math import log
from context_lab import windows

rows = defaultdict(Counter)
for word in ["mila", "milo", "lina", "lena"]:
    for context, target in windows(word, 3):
        rows[context][target] += 1
total = sum(row.total() for row in rows.values())
floor = -sum(n * log(n / row.total()) for row in rows.values()
             for n in row.values()) / total
print(total, round(floor, 4))
```

The result is 0.2773 nats per transition. Ambiguity comes from the initial context and from mil, which can precede a or o. This is a theoretical reference on the training data for this fixed window. A network may stop higher because of its parameter constraints or training time.

## Run a training loop in Python

```python
import torch
from context_lab import dataset, initialize, train_step, evaluate

data = dataset(["mila", "milo", "lina", "lena"], 3)
X, Y = data
p = initialize()
g = torch.Generator().manual_seed(73)
for step in range(50):
    ix = torch.randint(len(Y), (4,), generator=g)
    train_step(p, X[ix], Y[ix], rate=0.15)
print(round(evaluate(p, data), 3))
```

To run this example, unzip the lab files beside your script and use an environment with PyTorch. The function `randint` samples indices with replacement. Inside `train_step` we clear earlier gradients, call `backward()` and update under `no_grad()`. Here we evaluated on the names used to train the model. In [article 7](/articles/character-context/validation/) we will ask how it performs on unseen names.
