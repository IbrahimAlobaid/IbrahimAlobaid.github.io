# What does the last letter know?

Count what follows i in four names, then see what changes when you distinguish mi from li.

<h2 id="worked-example">When is the older letter worth remembering?</h2>

Cover the name you have typed, leaving only its last letter visible. You see i. Uncover one more slot and it reads mi. To measure what the reveal buys us, keep the names fixed and change only what the predictor can see.

@photo Two lines of letterpress type pass through a common letter and then branch. | The histories meet at the same last letter. Uncovering another position lets the model separate their paths.

Think of the four training names as a field notebook. The letter l follows i in two out of three observations. If we require mi, it follows in two out of two. For li we have only one observation. Keep the denominator beside every probability. Two successes out of two could change with the very next name.

@motion

## What follows the letter i?

Suppose you have typed `mi`. Would you suggest the same next character if the prefix were `li`? Start with just four names so that you can check every number by hand. Our training list is `mila`, `milo`, `lina` and `lena`. We use lowercase Latin letters and place a dot on either side of each name to mark its boundaries.

Read `.mila.` two characters at a time. Its pairs are `.m`, `mi`, `il`, `la` and `a.`. In each pair the first character asks the question and the second supplies its answer. This is a character bigram. Across the four names, `i` occurs three times. It leads to `l` twice and to `n` once. Sampling this row repeatedly would give `l` about two thirds of the time.

\[
P(l\mid i)=\frac{N_{il}}{\sum_j N_{ij}}=\frac{2}{3}
\]

## Remember one more character

Select `mi` in the lab and switch between remembering one and two letters. With two letters of history only two observations remain, and both select `l`. Try `li` next. Its single observation selects `n`. Add `mina` to the list and predict which fraction will change. The count below the plot tells you how much evidence supports that row.

@lab One letter of history or two?

## From a letter prediction to the probability of a name

Click “Sample this row” several times. Each click draws again from the same context, so different successors can appear. To generate a name, start at the dot, make each sampled letter the new context and stop at the next dot. We can also reverse the question. Given an existing name, what probability does the model assign to the path that spells it?

In our original list, half the names start with `m` and every `m` leads to `i`. After `i` the chance of `l` is two thirds. The letter `l` occurs four times and leads to `a` once; every `a` ends a name. The probability of spelling `mila` and then stopping is the product of these fractions.

\[
P(\mathtt{mila.}\mid\mathtt{.})\allowbreak
=\frac12\cdot1\cdot\frac23\cdot\frac14\cdot1=\frac1{12}
\]


## Measure the value of memory on a held-out letter

Try a fifth name, mina, as a test question. The old notebook assigns zero probability to n after mi. One repair is interpolation: mix the specific row with the broader row for i. Pick a weight of 0.6 for the specific row to keep the arithmetic visible. In a real experiment you could choose this weight on validation names.

```python
from collections import Counter

long_row = Counter("ll")       # observed after mi
short_row = Counter("lln")     # observed after i
weight = 0.6
p_n = (weight * long_row["n"] / long_row.total()
       + (1 - weight) * short_row["n"] / short_row.total())
print(round(p_n, 3))  # 0.133
```

The chance of n after mi increases from zero to about 0.133. If the longer context is entirely absent, fall back to the shorter row. If that row is absent too, use a fallback such as smoothed overall character frequencies. Our neural model will share evidence in another way, through its learned weights.

Bengio and colleagues connect sparsity of sequences to learning shared representations. [Original JMLR paper](https://jmlr.org/papers/v3/bengio03a.html)

**Check your understanding** · If mina were added to the training notebook, could its probability demonstrate that mixing improves performance on new names?

<details><summary>Read the reasoning</summary>

It would measure fit to the notebook. To measure generalization, reserve validation names before creating their windows.

</details>

## Count validation windows missing from training

Read the validation names and count positions whose exact context never appeared in training. Count positions, rather than unique contexts, because the same rare history can matter at several prediction steps.

```python
from pathlib import Path
from bigram_lab import split_names
from context_lab import windows

words = Path("names.txt").read_text(encoding="utf8").splitlines()
train, dev, _ = split_names(words)
for width in (1, 2, 3, 4):
    seen = {c for word in train for c, _ in windows(word, width)}
    contexts = [c for word in dev for c, _ in windows(word, width)]
    missing = sum(c not in seen for c in contexts)
    print(width, missing, len(contexts))
```

Among 22,801 validation transitions the missing counts are 0, 9, 187 and 1,218 for widths one through four. This measures context coverage. A familiar context can still have a previously unseen successor. Count (context, target) pairs to investigate that different question.

## Count the evidence in Python

```python
from collections import Counter

words = ["mila", "milo", "lina", "lena"]
after_i = Counter()
for word in words:
    padded = "." + word + "."
    for left, right in zip(padded, padded[1:]):
        if left == "i":
            after_i[right] += 1
print(after_i["l"], sum(after_i.values()))  # 2 3
```

The sign `=` assigns a value, while `==` checks equality. The `for` loop repeats its indented lines. The call to `zip` pairs the string with a copy starting one position later, and `+= 1` increments the counter for the actual successor of `i`. Run the lines in a Python file and change the letter inside the `if` condition.

With 27 symbols there are 27 one-character contexts and 19,683 potential three-character contexts, each with 27 possible targets. Many cells will stay empty. The neural model in this lesson lets contexts share trainable parameters. Start by [building its examples](/articles/character-context/window/). To generate a complete name with counts, revisit the [lesson 2 sampler](/articles/character-bigram/sample/#experiment).
