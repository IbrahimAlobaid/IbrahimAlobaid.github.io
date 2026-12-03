# Give each character two coordinates

Inspect the embedding table and compare character positions before and after training.

<h2 id="worked-example">Ask the map a question you can test</h2>

Imagine pinning every character to a board. Two nearby pins suggest a hypothesis: substituting one letter for the other may change the next prediction only slightly. Test it by keeping the rest of a prefix fixed and comparing the two output distributions.

@photo A pair of dividers measures two pins on a character coordinate board. | The distance compares two rows of the embedding table. The layers that read those rows also determine the effect on the prediction.

Before opening the learned map, use three friendly coordinates. Put a at the origin, e at (3, 0) and i at (3, 4). Walking horizontally and vertically from the origin to i takes seven units. The straight span of the dividers is five. The lab uses this straight-line distance.

@motion

## Turn an address into a trainable description

The index of `e` is 5 because the dot occupies index zero. That number locates the character but says little about its role in names. Create a table with a row per symbol and two columns. If the row for `e` in a hand-built example contains 0.2 and −0.7, both numbers form its embedding, whether the letter occurs at the start or the end of the window.

\[
C\in\mathbb{R}^{27\times d},\qquad e_i=C[i,:]
\]

## Read the map before and after training

Each dot in the lab is a real row of the three-context model. The two coordinates are horizontal and vertical. Distance is the square root of the sum of their squared differences. Pick two letters and compare their distance at initialization and after 3,000 updates. Proximity suggests a question you can test: does the model use them similarly in a particular context? The axes have no assigned linguistic meaning, and a different initialization can yield a different map.

@lab Learned character map


## Why does the first axis have no built-in phonetic meaning?

Turn the whole board one quarter turn. Point (3, 4) moves to (−4, 3), but its distance from the origin is still five. Even a prediction can stay fixed when the vector that reads the embedding rotates with it. The code checks what matters to this neuron: the interaction between coordinates and readout.

```python
from math import dist

def turn(vector):
    x, y = vector
    return -y, x

def score(x, w):
    return sum(a * b for a, b in zip(x, w))

x, weights = (3, 4), (2, -1)
assert score(x, weights) == score(turn(x), turn(weights)) == 2
assert dist((0, 0), x) == dist((0, 0), turn(x)) == 5
print(turn(x), score(x, weights))  # (-4, 3) 2
```

Suppose e appears twice and the contributions to its first coordinate's gradient are 0.3 and −0.1. Row e receives their sum, 0.2. Updating that row can affect any other prefix that uses e. A plot of nearest neighbors alone cannot tell you the size of that change.

PyTorch documents embedding as a lookup indexed by symbol IDs. [Embedding reference](https://docs.pytorch.org/docs/stable/generated/torch.nn.Embedding.html)

**Check your understanding** · What if we double every embedding coordinate and divide every first-layer input weight by two?

<details><summary>Read the reasoning</summary>

Each coordinate–weight product stays fixed. With biases and later layers held constant, scores and probabilities stay fixed while all embedding distances double.

</details>

## Swap one character and measure the whole distribution

Train on four names, replace m with l in the window .mi, and hold the dot and i fixed. Half the sum of absolute differences between the two output distributions is called total variation distance. It ranges from zero to one.

```python
import torch
from context_lab import dataset, initialize, logits, train_step

x, y = dataset(["mila", "milo", "lina", "lena"], 3)
p = initialize(k=3)
for _ in range(100):
    train_step(p, x, y, rate=.15)
with torch.no_grad():
    # .mi and .li: replace only the middle character
    probs = logits(p, torch.tensor([[0, 13, 9], [0, 12, 9]])).softmax(1)
    distance = (probs[0] - probs[1]).abs().sum() / 2
    print(round(distance.item(), 3))
```

The supplied settings give about 0.376. Imagine moving probability mass between letters to turn the first distribution into the second. That is how much must move. Try the same substitution in another slot to see whether the readout uses it the same way.

## Look up a whole batch at once

```python
import torch

C = torch.zeros(27, 2)
C[5] = torch.tensor([0.2, -0.7])
X = torch.tensor([[0, 5, 5], [5, 0, 5]])
emb = C[X]
print(tuple(emb.shape))          # (2, 3, 2)
print(emb[0, 1].tolist())        # approximately [0.2, -0.7]
```

Each integer in `X` becomes a two-number row. The result has one dimension for examples, one for positions and one for the coordinates within each embedding. Multiplying a one-hot vector active at index 5 by the table would select the same row. Indexing reads it directly. When a letter occurs several times, backpropagation adds the contributions from those positions into its shared row.

A neural language modeling paper studied learning symbol representations jointly with a next-word predictor. Here we adapt that idea to characters. Next, [combine the embeddings in order](/articles/character-context/hidden/). [Research paper, JMLR](https://www.jmlr.org/papers/v3/bengio03a.html)
