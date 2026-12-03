# Does context help on unseen names?

Compare two context lengths and a counting baseline on the same held-out names.

<h2 id="worked-example">Was it the context or the larger network?</h2>

Picture three trays of cards. One updates the weights, another helps choose settings, and the third stays closed until selection is over. Open the last tray after every redesign and its answers start to influence the design itself.

@photo Three card trays, one closed, with a magnifier over the middle tray. | Split complete names before extracting windows. Identical spellings belong in the same split.

Another comparison hides in the weight count. Lengthening the window while holding hidden width fixed adds connections. In the animation, narrow the hidden layer of the longer-window model until both budgets return to 1,101 parameters. Now we can ask how to spend a fixed budget between history and width.

@motion

## Decide which names the model may see

After training on four names, a few samples can look convincing. A harder question is how well the model reads an unfamiliar name. We used all 32,033 records in the project file. We sorted the unique spellings, shuffled them with seed 42 and split them approximately 80/10/10. Repeated copies of a spelling stay together. This produced 25,640 training records, 3,196 validation records and 3,197 test records.

\[
L_{\rm dev}=-\frac{1}{T_{\rm dev}}\sum_t\log p(y_t\mid X_t)
\]

The denominator counts every transition, including each name’s stop. The baseline is a bigram table with one added to every cell. The neural models use two embedding dimensions, 32 hidden units and batches of 64. We trained one model with a one-character window and another with three, using the same batch indices. A longer window also adds first-layer weights, so this comparison is specific to these configurations.

## Read two curves and a baseline

Select the three-character context and move from update 100 to 3,000. Each stored point is measured on an entire split. At step 3,000 its validation loss is about 2.437, compared with 2.457 for counts. Switch to a one-character window: its validation loss is about 2.556. Including the counting baseline shows that simply adding a neural layer did not beat counting in this experiment.

@lab Compare on the names dataset


## Repeat the comparison on 32,033 records at equal capacity

We ran an additional experiment separate from the curves in the lab. Both models had embedding dimension 2 and 1,101 parameters. The one-character model used 34 hidden units and the three-character model used 30. Both saw the same split, minibatch indices and learning-rate schedule for 3,000 updates. We varied the weight initialization seed and recorded **validation loss per transition**, in nats. Lower is better.

| Initialization seed | One character | Three characters |
|---|---:|---:|
| 17 | 2.55433 | 2.43089 |
| 42 | 2.55187 | 2.44705 |
| 83 | 2.55646 | 2.44033 |

```python
from math import exp
from statistics import mean

short = [2.55433, 2.55187, 2.55646]
long = [2.43089, 2.44705, 2.44033]
gain = mean(short) - mean(long)
print(round(gain, 3), round(exp(-gain), 3))  # 0.115 0.892
```

Mean loss drops by about 0.115 nats in these runs. Exponentiating the difference gives a perplexity ratio around 0.89, or roughly 11% lower character-level perplexity including stops. Spending part of the budget on a longer history paid off here. A different alphabet, corpus or width may change that ordering. To reproduce the actual training, unzip the lab and run `python compare_contexts.py`.

See the [scikit-learn validation guide](https://scikit-learn.org/stable/modules/cross_validation.html) and the [original names corpus](https://github.com/karpathy/makemore).

**Check your understanding** · Why not pick the setting that generated the three nicest-looking names?

<details><summary>Read the reasoning</summary>

That choice depends on the sampling seed and the reader's taste. Validation loss scores every observed target on unseen names. Samples can then answer a separate question about diversity.

</details>

## Choose the denominator before interpreting perplexity

One short name contributes two observed transitions; a longer one contributes six. Should each name get a vote, or each transition? Give every observed target probability 0.5 in the first and 0.8 in the second, then calculate perplexity both ways.

```python
from math import exp, log

# Each entry stores the probability of the actual next symbol.
short_name = [.5, .5]
long_name = [.8] * 6
losses = [[-log(p) for p in name] for name in (short_name, long_name)]
by_name = sum(sum(row) / len(row) for row in losses) / len(losses)
by_step = sum(map(sum, losses)) / sum(map(len, losses))
print(round(exp(by_name), 3), round(exp(by_step), 3))
```

Equal weights for names give 1.581. Equal weights for transitions give 1.406. This series uses the second convention, including stops. Before comparing published scores, check the unit of measurement and the tokenization.

## Choose a configuration before revealing test loss

If training loss keeps falling while validation loss rises, investigate overfitting. A small gap alone cannot establish good performance; also compare against a baseline. Select a configuration using validation, then reveal its test loss. Repeatedly changing settings in response to test scores effectively makes that split another validation set.

```python
from pathlib import Path
from bigram_lab import counts, mean_nll, split_names

words = Path("names.txt").read_text(encoding="utf8").splitlines()
train, dev, test = split_names(words)
print(len(train), len(dev), len(test))       # 25640 3196 3197
print(round(mean_nll(counts(train), counts(dev), 1), 3))  # 2.457
```

To reproduce the two neural runs, extract the lab ZIP in one directory and run `python context_lab.py`. It uses rate 0.15 for the first 1,500 updates and 0.05 for the last 1,500. Try changing embedding dimension while keeping the remaining choices fixed and record validation loss before choosing a new setting. In [the final lab](/articles/character-context/generate/) you will sample from these same saved weights.
