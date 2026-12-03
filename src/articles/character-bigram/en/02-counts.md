# Map the character pairs

Count a few pairs by hand, then explore which cells light up across thousands of names.

## Give each pair a counter

In the previous article we collected pairs. Now we want to know how often each pair occurred. Give each ordered pair a counter and add one each time you see it. Reading `emma` adds one observation to `.e`. Reading `ella` adds a second.

```python
from collections import Counter

names = ["emma", "ella", "ava"]
tally = Counter()
for word in names:
    text = "." + word + "."
    tally.update(zip(text, text[1:]))
print(tally[(".", "e")], tally[("e", "m")])  # 2 1
```

A `Counter` collects frequencies under keys. An ordered pair is the key here, so `("e", "m")` is different from `("m", "e")`. The `update` method adds one to the count for each item it receives.

## Use the current letter as the row

Our vocabulary contains 26 lowercase Latin letters and the boundary. Put them in the order `.abcdefghijklmnopqrstuvwxyz`. The dot has index 0 and `a` has index 1. Write \(N_{ij}\) for the number of times character \(j\) followed character \(i\). Each observation increments one cell.

\[
N_{ij}\leftarrow N_{ij}+1,\qquad N\in\mathbb{N}_0^{27\times27}
\]

Select row `e` and column `m` in the lab. Note the count, then add another `emma` to the training list. Which other cells change? Switch to the full dataset. There are 4,410 records starting with `a`, so cell `.` to `a` contains 4410.

@lab Transition heatmap

## Check the map with two totals

Every name leaves the start boundary once. The sum of the first row therefore equals the number of names. Every pair contributes to exactly one cell, so the sum of the entire map equals the number of examples. For the small dataset these totals are 3 and 14. A dark cell with count zero means the pair was absent from this sample.

```python
from bigram_lab import alphabet, counts, toy

N = counts(toy)
print(N[0][alphabet.index("e")])   # 2
print(sum(N[0]), sum(map(sum, N)))  # 3 14
```

Place [the Python lab file](/articles/code/character-bigram/bigram_lab.py) beside your examples. The method `index` converts a character to its position. The function `sum` adds a row, and `map(sum, N)` calculates every row total before the outer sum adds them together. The map now records everything this model observed. A count of two alone still doesn't tell us how likely a name is to start with a particular letter.

## Audit a heatmap before trusting its colors

Put `aba` and `aa` in a ledger. Increment one cell for every arrow. At the end, inspect `a`. Four arrows entered it and four left it. Flow balances for every symbol because each name is a closed path from the boundary back to itself. The grand total is seven and the boundary row sums to two, the number of records.

A transposed table passes all three checks. Add an orientation check with a known asymmetric path. For `ab` alone, the boundary leads to `a` once and `a` never leads back to the boundary. That single example catches the row/column reversal that a grand total cannot detect.

## When the same name appears twice

Copying `aba` ten times gives its transitions ten votes. In a birth register, each record may represent a different person. In a dictionary of spellings, duplicates may be an import error. Write down what one row represents before deciding whether to keep repeated records. Python’s `Counter` makes a useful independent audit for a small table. [Python counter documentation](https://docs.python.org/3/library/collections.html#collections.Counter)

@motion

```python
from collections import Counter

def ledger(words):
    result = Counter()
    for word in words:
        padded = "." + word + "."
        result.update(zip(padded, padded[1:]))
    return result

cells = ledger(["aba", "aa"])
assert sum(cells.values()) == 7
for char in ".ab":
    outgoing = sum(n for (a, b), n in cells.items() if a == char)
    incoming = sum(n for (a, b), n in cells.items() if b == char)
    print(char, incoming, outgoing)
    assert incoming == outgoing
oriented = ledger(["ab"])
assert oriented[".", "a"] == 1 and oriented["a", "."] == 0
```

Choose “My names” in the interactive heatmap and enter the two ledger names. Predict the end cell first, then inspect the grand total. This checks the meaning of the visualization alongside its arithmetic.

## Check your understanding

Which cell increases when m follows e?

1. Row e, column m
2. Row m, column e
3. The diagonal

<details>
<summary>Reveal the answer and reasoning</summary>

**Row e, column m**. The row identifies the known character and the column identifies its successor.

</details>

## When does a square chart become expensive?

A one-character history gives our heatmap 27 rows and 27 columns. Two characters allow up to \(27^2\) histories, each with 27 targets. In general the dense allocation has \(V^{k+1}\) cells for a history of length \(k\). Boundary rules make some histories impossible, and a bigger alphabet or longer memory makes dense storage expensive.

Build a ledger that opens a page only when a history appears. A page key is a string such as `an`. Its entries count only observed successors. Handling a missing page is a probability-model decision. The counting stage simply reports the evidence. Our training split contains 592 distinct two-character histories and 5,760 occupied history–target cells. Adding their counts gives 182,666 transitions. Distinct cells describe the size of the ledger, while their summed counts describe the amount of evidence.

## Count two batches and merge them

Splitting at name boundaries allows independent batches. For each history and target the full count is the sum of the batch counts. Add the counts before normalizing. If one batch saw a context once and another saw it 99 times, giving their probability rows equal weight gives the small batch disproportionate influence. Python’s `Counter.update` adds the frequencies for each key. [Python counter update semantics](https://docs.python.org/3/library/collections.html#collections.Counter.update)

```python
from collections import Counter
from pathlib import Path
from bigram_lab import context_counts, split_names

words = Path("names.txt").read_text(encoding="utf-8").splitlines()
train, _, _ = split_names(words)
mid = len(train) // 2
left = context_counts(train[:mid], 2)
right = context_counts(train[mid:], 2)
for history, row in right.items():
    left.setdefault(history, Counter()).update(row)
single_pass = context_counts(train, 2)
assert left == single_pass
print(len(left), sum(len(row) for row in left.values()))
print(sum(sum(row.values()) for row in left.values()))
```

For a fixed window width the counter visits each transition once and stores only occupied cells. It can consume names one record at a time. The assertion checks every frequency at its original address, which a check on the grand total would miss. Cutting a name between batches would introduce a false boundary, so each batch contains complete records.

In [article 3](../rows/) we'll choose the right denominator.
