# Sample a name from a trained network

Supply a prefix and follow how each new character changes the next distribution.

<h2 id="worked-example">Who picks the letter once the network has learned the odds?</h2>

Imagine a wheel whose sectors have the probabilities of the letters. The network supplies the sector sizes. The decoding strategy tells us how to use the wheel. Always taking the biggest sector repeats the same continuation from identical inputs. Sampling also gives smaller sectors a chance.

@photo A typesetter wheel with a pointer and a strip waiting for another letter. | Append the character you draw to the context, then calculate a new wheel for the next step.

Try a different rule on four letters with masses 0.55, 0.30, 0.10 and 0.05. Keep the smallest set of the most probable characters covering at least 80% of the mass. Two letters suffice because they cover 0.85. Step through the animation to see how their new probabilities sum to one.

@motion

## When a prediction becomes an input

During training the names file supplied the actual next letter after each prediction. During generation there is no written name to consult. Begin with dots, compute the probabilities and draw an index from that distribution. If a letter is drawn, append it to the name and slide it into the window. A dot completes the name. The model’s sampled answer has become part of the next question.

Enter `mi` as a prefix and use a three-character context. Generation starts from `.mi`. Switch to one character of context and it starts from `i`. Inspect the letter probabilities in both models before drawing. Changing the prefix or seed starts a fresh run, and replaying with identical settings reproduces the same sequence.

\[
p_j(T)=\frac{\exp(z_j/T)}{\sum_r\exp(z_r/T)},\qquad T>0
\]

## Test the effect of temperature

At temperature 1 we sample from the learned distribution. A lower temperature magnifies score differences and concentrates probability on high-scoring letters. A higher temperature flattens the distribution. Keep the seed and prefix fixed and vary temperature. Two runs can agree on the first draw and diverge later. The bars show the five highest-probability options, while all 27 symbols take part in the draw.

@lab Character-by-character sampler


## Implement nucleus sampling and compare it with temperature

Temperature redistributes mass across all outcomes with finite scores. Nucleus sampling, also called top-p, sorts probabilities in descending order, retains the shortest prefix reaching a mass threshold and renormalizes before drawing. The code separates construction of the distribution from the draw so you can inspect the numbers.

```python
from random import Random

def nucleus(probabilities, threshold):
    if not 0 < threshold <= 1:
        raise ValueError("threshold must be in (0, 1]")
    kept = {}
    total = 0.0
    for symbol, mass in sorted(probabilities.items(), key=lambda p: -p[1]):
        kept[symbol] = mass
        total += mass
        if total >= threshold:
            break
    return {symbol: mass / total for symbol, mass in kept.items()}

row = nucleus({"a": .55, "b": .30, "c": .10, "d": .05}, .8)
print({key: round(value, 3) for key, value in row.items()})
# {'a': 0.647, 'b': 0.353}
print(Random(7).choices(list(row), weights=list(row.values()), k=5))
```

Raise the threshold to 0.91 and c joins the nucleus. Lower it to 0.5 and only a remains. With name generation, the stop symbol might fall outside the nucleus on some steps. Keep a maximum length and distinguish reaching it from a naturally sampled ending. The lab lets you try temperature, while the Python example lets you try the threshold.

Holtzman and colleagues investigated this decoding rule for long-form text. Here we apply the selection mechanics to a tiny alphabet. [Original paper](https://arxiv.org/abs/1904.09751)

**Check your understanding** · If two prefixes have the same top-ranked letter, can we conclude the model treats them identically?

<details><summary>Read the reasoning</summary>

Compare all probabilities. The top letter may keep its place while substantial probability moves among the other letters. Compare within the same model with temperature and decoding policy held fixed.

</details>

## Measure repetition and novelty across a batch of names

Train on the four names and draw once with each seed from 0 to 31. Separate naturally completed draws, count distinct spellings and count how many draws exactly match a training name.

```python
from collections import Counter
from context_lab import dataset, initialize, train_step, generate

train = ["mila", "milo", "lina", "lena"]
x, y = dataset(train, 3)
p = initialize(k=3)
for _ in range(100):
    train_step(p, x, y, rate=.15)
draws = [generate(p, k=3, seed=s) for s in range(32)]
finished = [w for w in draws if not w.endswith("…")]
print("finished", len(finished), "distinct", len(set(finished)))
print("training matches", sum(w in train for w in finished))
print(Counter(finished).most_common(3))
```

In the reference run all 32 draws finished, yielding 19 distinct spellings. Thirteen draws exactly matched a training name. Sampling a learned distribution permits repeats. A spelling absent from this small training set may still be common in the world. Report the definition you actually measured.

## Run the complete cycle in Python

```python
from context_lab import dataset, initialize, train_step, generate

X, Y = dataset(["mila", "milo", "lina", "lena"], k=3)
p = initialize(k=3)
for _ in range(100):
    train_step(p, X, Y, rate=0.15)
print(generate(p, k=3, prefix="mi", seed=7))
print(generate(p, k=3, prefix="mi", seed=7))  # same draw sequence
```

This short example trains on four names. The browser sampler uses the weights learned on the full training split. A seed repeats a run within its own implementation; Python and browser random generators can produce different sequences. The lab ends a run after 24 additional letters if no boundary has appeared and reports that limit explicitly.

Finish with a testable question. Pick two prefixes with the same last character, such as `mi` and `li`. Compare their starting distributions with one character of context and then with three. With one they are identical within the same model; with three they can diverge. This links the distinction you saw in article 1 to a decision made by a network you have trained and evaluated.
