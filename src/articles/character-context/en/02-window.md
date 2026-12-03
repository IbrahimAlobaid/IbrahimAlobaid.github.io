# Slide a window across a name

Turn a name into a set of questions, each with a context and one target.

<h2 id="worked-example">Build a question that cannot reveal its answer</h2>

Imagine moving a strip of type under a frame. Three letters are visible. Your finger hides the next one, which is what the network must predict. Slide the strip before recording the question and the answer slips into the input.

@photo A sliding frame over a strip of individual letter tiles. | The frame holds the current input. The next tile is the target. Advance only after recording it.

Follow emma through the animation. Three start symbols fill the initially empty history. At the other end of the strip the last prediction is the stop symbol. Count the frames before running any code. A four-letter name supplies five examples whether the frame exposes one slot or three.

@motion

## Write the question before revealing the answer

We know the next character because we have the complete written name. The model must make its prediction before seeing that character. Choose a window of three. Before reading `emma`, put `...` in the window and record `e` as its target. Only after recording this example do we drop the first dot and append `e`. The new question is `..e` and its target is `m`.

\[
X_t=(x_{t-k},\ldots,x_{t-1}),\qquad y_t=x_t
\]

## Follow a name from start to stop

Advance until the context is `emm`. What is its target? After predicting `a`, one example remains: context `mma` with the dot as target. Even a single-letter name gives two examples, one to start and one to finish. Try `a`, then return to `emma` and change the width. The number of input columns changes while the five targets stay the same.

@lab Context window


## A small test that catches a costly off-by-one error

Two arrays of indices can look plausible even when a target slipped into the input. Test the window builder on two hand-written names. Both must start with fresh padding and both must supply their own final stop. This catches an accidental join between the end of one name and the beginning of the next.

```python
def windows(word, width):
    history = "." * width
    for target in word + ".":
        yield history, target
        history = (history + target)[-width:]

groups = [list(windows(word, 3)) for word in ("ab", "c")]
assert groups == [[("...", "a"), ("..a", "b"), (".ab", ".")],
                  [("...", "c"), ("..c", ".")]]
for group in groups:
    for (prev, target), (curr, _) in zip(group, group[1:]):
        assert curr == prev[1:] + target
print(sum(map(len, groups)))  # 5
```

A second invariant is that each new window keeps the last two old slots and appends the previous target. You can check this on any corpus without knowing the actual names ahead of time. Test within each name. If a mutable list stores the window, copy it before saving it or build a new list each step.

For the sequence-probability argument at word level, see [Dive into Deep Learning](https://d2l.ai/chapter_recurrent-neural-networks/language-model.html).

**Check your understanding** · If you widen the window from three to five, how many targets do the names ab and c produce together?

<details><summary>Read the reasoning</summary>

Five. There are three actual letters and two stops. The width of the input changes while the target positions stay fixed.

</details>

## Stream the windows one at a time

A generator can emit each (context, target) pair on demand. Execution resumes where it stopped when you request the next pair. This lets you count targets in a large file without storing a matrix of every window.

```python
from collections import Counter

def stream(names, k):
    for word in names:
        padded = "." * k + word + "."
        for i in range(k, len(padded)):
            yield padded[i-k:i], padded[i]

names = ["ab", "aba", "b"]
for width in (1, 3, 5):
    counts = Counter(y for _, y in stream(names, width))
    assert counts["."] == len(names)
    assert sum(counts.values()) == sum(len(w) + 1 for w in names)
    print(width, sorted(counts.items()))
```

The three names give three stops, three a targets and three b targets at all three widths. Correct target frequencies alone can hide an alignment bug. Pair this count with the ordering test above.

## Store the indices in two tensors

```python
alphabet = ".abcdefghijklmnopqrstuvwxyz"
word, k = "emma", 3
context = [0] * k
X, Y = [], []
for target in word + ".":
    X.append(context)
    Y.append(alphabet.index(target))
    context = context[1:] + [Y[-1]]
print(X[0], Y[0])    # [0, 0, 0] 5
print(X[-1], Y[-1])  # [13, 13, 1] 0
```

The `append` method adds an item at the end. The slice `[1:]` takes everything after the first item, and `[-1]` reads the last item. Concatenation here creates a fresh list on each iteration, preserving the earlier contexts in `X`. If you modify a single list in place instead, store a copy each time.

Reset the window to dots for each new name. For evaluation, split names into training, validation and test sets before making windows. This avoids carrying one name into the next or training on pieces of a held-out name. Indices are still just addresses. In [the next experiment](/articles/character-context/embedding/) we will read the numbers stored at those addresses.
