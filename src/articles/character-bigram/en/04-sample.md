# Generate a name, one letter at a time

Follow a random draw and use its result as the starting point for the next step.

## Let the probabilities choose a letter

In the starting row of our small dataset, `a` has probability \(1/3\) and `e` has probability \(2/3\). Imagine a line one unit long. Give its first third to `a` and the rest to `e`. Draw a number \(u\) between zero and one. A draw of 0.20 selects `a`, while 0.80 selects `e`. Over many draws, each segment's length determines its frequency.

\[
u\sim U[0,1),\qquad
F_i(k)=\sum_{r=0}^{k}P(r\mid i),\quad\allowbreak j=\min\{k:F_i(k)>u\}
\]

Read the formula as adding probabilities in order until the running total exceeds the draw. Always choosing the longest segment would discard possible but less common letters and could trap the generator in a repeated transition.

## Feed the result back as the next input

Start at the dot. If you draw `e`, write it down and move to its row. If the next draw selects `m`, go to row `m`, where another `m` or an `a` is possible. A dot ends the name. The model can produce `ema` after seeing only `emma`, `ella`, and `ava`. It recombines transitions that it has observed.

@lab Step-through name generator

Take one step at a time. Read the previous character, the random draw, and the row used to select the next character. Reset with the same seed to reproduce the sequence, then change the seed. The lab imposes a step limit and tells you if the limit is reached. Only a sampled boundary is a learned ending.

## Repeat the experiment in Python

```python
import random
from bigram_lab import counts, generate, probabilities, toy

P = [probabilities(row) for row in counts(toy)]
rng = random.Random(7)
for _ in range(3):
    print(generate(P, rng))
```

The call `Random(7)` creates a generator with a known initial state. Reuse it for the three names so its state advances with each draw. Inside `generate`, `rng.choices` selects an index with the row's weights. PyTorch's `torch.multinomial` plays a similar role and accepts a seeded generator. The seed makes runs repeatable within a particular implementation. Libraries with different random number algorithms can produce different sequences.

One generated name may seem plausible and another peculiar.

## Give a sampling wheel a temperature

Imagine a wheel with weight three for the end of the name and one for `v`. Greedy decoding always stops. Sampling leaves room for longer names. A positive temperature \(T\) adjusts the sharpness after training. Starting from probabilities \(p_j\), the adjusted distribution is

\[
q_j(T)=\frac{p_j^{1/T}}{\sum_k p_k^{1/T}}.
\]

At \(T=1\) the end still gets three quarters. Halving the temperature squares the weights and gives it nine tenths. Raising it to two takes their square roots, giving about 0.634. Predict the direction before playing the animation. The code prints the theoretical probability beside its frequency in 2,000 seeded draws. The gap is finite-sample variation. [Weighted sampling in Python](https://docs.python.org/3/library/random.html#random.choices)

## Can a name keep growing?

In the toy row for `m`, a self-loop returns to `m` with probability one half. Once there, the chance of three successive loops is \(1/8\), and ten loops have probability \(1/1024\). Distinguish a model-selected end from truncation imposed by a length cap. Positive smoothing also assigns probability to an immediate boundary-to-boundary transition. If your application requires a nonempty name, document whether you reject the entire empty sample or suppress the end at the first step.

@motion

```python
from random import Random

for temperature in (0.5, 1.0, 2.0):
    weights = [v ** (1 / temperature) for v in (3, 1)]
    expected = weights[0] / sum(weights)
    draws = Random(7).choices([".", "v"], weights=weights, k=2000)
    print(temperature, round(expected, 4), draws.count(".") / len(draws))
```

Repeat with twice as many draws. A temperature that looks convincing can still produce unfamiliar names, since the generator’s entire memory is the last character.

## Check your understanding

When is a sampled name complete?

1. When a letter repeats
2. After the first letter
3. When the boundary is drawn

<details>
<summary>Reveal the answer and reasoning</summary>

**When the boundary is drawn**. A sampled boundary is the target that represents the end of a name.

</details>

## Which name of a given length is most probable?

A name generator might need a random example or the most probable name with exactly two letters. The latter is a search problem. Give a tiny model start probabilities 0.6 for `a` and 0.4 for `b`. After `a`, assign 0.4, 0.2 and 0.4 to `a`, `b` and the end. After `b` assign 0.05, 0.05 and 0.9. Greedy decoding gives `aa` with full path probability 0.096. Yet `ab` has probability 0.108. The final stop changes the ranking.

There are \(|A|^L\) possible strings of length \(L\). Keep only the best path ending in each letter at each position. Two paths ending in the same letter share all future conditional probabilities in a bigram model. The weaker path cannot overtake the stronger one when extended by the same suffix. This is the dynamic-programming principle behind Viterbi. Berkeley develops it for hidden states; here the states are the letters themselves. [Berkeley’s Viterbi algorithm](https://inst.eecs.berkeley.edu/~cs188/textbook/hmms/viterbi.html)

Write \(w_{ij}=\ln P(j\mid i)\) for the log probability of an edge.

\[
D_t(j)\allowbreak=\max_i\{D_{t-1}(i)+w_{ij}\}.
\]

## Recover the word from its backpointers

For each winning score record the predecessor that produced it. At the final position include the stop probability, choose the winning last letter and follow the backpointers in reverse. Dense decoding costs \(O(L|A|^2)\) time and \(O(L|A|)\) space for reconstruction. The example uses positive lengths and a strictly positive teaching table. With sparse probabilities, exclude zero-probability transitions from the candidates.

@decoder

```python
from itertools import product
from math import exp, isclose, log, prod

P = {".": {"a": .6, "b": .4},
     "a": {"a": .4, "b": .2, ".": .4},
     "b": {"a": .05, "b": .05, ".": .9}}
letters = "ab"

def best_word(length):
    scores = {".": 0.0}
    parents = []
    for _ in range(length):
        layer, parent = {}, {}
        for end in letters:
            parent[end] = max(scores, key=lambda prev: scores[prev] + log(P[prev][end]))
            prev = parent[end]
            layer[end] = scores[prev] + log(P[prev][end])
        parents.append(parent)
        scores = layer
    last = max(scores, key=lambda c: scores[c] + log(P[c]["."]))
    probability = exp(scores[last] + log(P[last]["."]))
    rev = []
    for parent in reversed(parents):
        rev.append(last)
        last = parent[last]
    return "".join(reversed(rev)), probability

for length in range(1, 5):
    word, probability = best_word(length)
    def mass(chars):
        padded = (".", *chars, ".")
        return prod(P[l][r] for l, r in zip(padded, padded[1:]))
    assert isclose(probability, max(mass(s) for s in product(letters, repeat=length)))
    print(length, word, round(probability, 5))
```

The check enumerates all strings of lengths one through four and verifies that exhaustive search agrees with the decoder. The displayed probability is the joint probability of emitting the letters and then stopping from the start boundary. To condition on length, divide by the total mass of all names of that length. The denominator is common to every candidate of a given length, so the winner stays the same.

To compare models with a measurable criterion, give both a known name and inspect the probabilities they assigned to its letters in [article 5](../score/).
