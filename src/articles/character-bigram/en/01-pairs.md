# What can a name teach a model?

Turn one name into a sequence of questions with an input character and a target.

## From predicting a number to predicting a letter

At the end of lesson 1, a network took three numbers and returned one prediction. Imagine typing a name. The last character on screen is `e`. What would you suggest next? In `emma` the answer is `m`. In `ella` it is `l`. Both answers are correct in different examples. We'll ask the model for a **probability distribution** over possible letters.

A **bigram** training example consists of two adjacent characters. The first is the known input and the second is the target to predict. The model sees a single previous character at each step. If two different prefixes end in the same letter, they receive the same predictions.

## Teach the model where a name begins and ends

The names in this lab use lowercase Latin letters. Write `emma` on paper. Its four letters form three internal pairs. How can we learn that `e` can start a name and that a name may end after `a`? Put a dot at either end. A dot supplied to the generator means “start.” A dot drawn by the generator means “stop.”

\[
\mathtt{.emma.}\quad\longrightarrow\allowbreak
\mathtt{.e},\ \mathtt{em},\ \mathtt{mm},\ \mathtt{ma},\ \mathtt{a.}
\]

Follow the pairs with your finger. The target of each pair becomes the input to the next. A name of length \(k\) gives \(k+1\) examples, including the stop. Change the spelling in the lab and predict the number of pairs before stepping through them.

@lab Walk through a name

## Write a two-character window in Python

Save the lines below in a file called `pairs.py` and run `python pairs.py`. On the first line, the quotes delimit a string and `=` gives it the name `word` so the next line can use it. The `print` function displays the value inside its parentheses.

```python
word = "emma"
padded = "." + word + "."
examples = list(zip(padded, padded[1:]))
print(examples)
print(len(examples))  # 5
```

The `+` operator joins strings. The slice `padded[1:]` takes everything starting at index 1. The function `zip` reads the original string beside its shifted copy and stops when the shorter one ends. The `list` call collects the pairs so you can print and count them.

We'll start with `emma`, `ella`, and `ava`. After adding boundaries they yield 5, 5, and 4 transitions, giving 14 training examples. The full names file contains 32,033 records and 228,146 transitions. Process each name separately so that the last letter of one name never becomes the neighbor of the first letter in another.

## A name boundary is a data decision

Suppose a register has two lines, `ab` and `ca`. Joining the lines invents a transition from `b` to `c`. Sorting characters before taking pairs also destroys their direction. Treat each line as a separate trip from the boundary back to the boundary. The two trips issue six transition tickets, including two departures and two returns. Follow the first trip in the animation and notice where the second one begins.

## What changes with an Arabic name?

The first letter in آدم can be stored as one code point or as an alif followed by a combining maddah. The spellings can look identical on screen while yielding different numbers of Python character pairs. The example compares them before and after normalization. Decide how to normalize before learning a vocabulary and apply that decision at evaluation and generation time. NFC unifies canonically equivalent sequences. Decisions such as retaining vowel marks or folding different alifs depend on the task. [Unicode normalization standard](https://www.unicode.org/reports/tr15/)

@motion

```python
from collections import Counter
from unicodedata import normalize

def transitions(word):
    padded = "." + word + "."
    return list(zip(padded, padded[1:]))

edges = Counter(edge for name in ("ab", "ca") for edge in transitions(name))
assert sum(edges.values()) == 6 and edges["b", "c"] == 0
variants = ["آدم", "ا\u0653دم"]
print([len(transitions(v)) for v in variants])  # [4, 5]
assert transitions(normalize("NFC", variants[0])) == transitions(normalize("NFC", variants[1]))
```

The interactive lab uses 26 lowercase Latin letters and a boundary. The Arabic example runs independently. Before adapting the lab to a new register, choose the unit you want to predict and test what happens with a shadda or another combining mark. The training file comes from Andrej Karpathy’s educational project. [Names and the original makemore project](https://github.com/karpathy/makemore)

## Check your understanding

How many pairs does emma produce after adding boundaries?

1. 3
2. 4
3. 5

<details>
<summary>Reveal the answer and reasoning</summary>

**5**. One pair enters the first letter, three connect letters, and one ends the name.

</details>

## What information may the model remember?

Imagine an editor suggesting the next character of a name. After `an` and `en` the bigram sees the same state, `n`. Even a thousand observations of each prefix leave the editor with a single distribution to show both users. Increasing the number of parameters inside that row cannot recover the discarded character. This gives us a testable hypothesis for the series: does the penultimate character help predict the next one on held-out names?

Build a sliding window to test it. The history \(h\) contains the last \(k\) symbols and the target is their immediate successor. Pad the left with \(k\) boundaries and the right with just one. A one-character history and a two-character history then predict precisely the same targets, including the first letter and the end. A four-letter name produces five targets in both experiments. Keeping that denominator fixed will matter when we compare losses. [N-gram language models and the chain rule](https://web.stanford.edu/~jurafsky/slp3/3.pdf)

## Slide the window through three names

Write `anna`, `anne` and `lena` on separate lines. After `nn` the letters `a` and `e` each occur once. After `en`, only `a` occurs. The program emits a history and target together for every position. Predict the last two-character history in `anne` and its target before inspecting the printed events.

```python
from bigram_lab import context_events, context_counts

names = ["anna", "anne", "lena"]
for width in (1, 2):
    events = list(context_events("anne", width))
    print(width, events)
    assert len(events) == len("anne") + 1

two = context_counts(names, 2)
print(dict(two["nn"]), dict(two["en"]))
assert two["nn"] == {"a": 1, "e": 1} and two["en"] == {"a": 1}
assert sum(sum(row.values()) for row in two.values()) == 15
```

The last history is `ne` and the target is the boundary. Before adapting the window to Arabic names, define “character.” For example, مّ contains a meem and a shadda in two code points, yet a reader may perceive them as one unit. Unicode specifies boundaries for extended grapheme clusters. The downloadable experiment uses the lowercase Latin alphabet of the supplied corpus. [Unicode text segmentation](https://www.unicode.org/reports/tr29/)

In [article 2](../counts/) we'll give each pair a cell of its own.
