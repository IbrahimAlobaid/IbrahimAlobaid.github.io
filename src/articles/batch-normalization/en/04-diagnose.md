# Read two layers from the inside

Compare activation and gradient distributions and the size of an SGD update in a name model.

<h2 id="worked-example">How can two similar losses hide different internal states?</h2>

A single engine gauge rarely tells you which part needs adjustment. Likewise, a reasonable loss can conceal a saturated layer. Read three instruments together in the name model: minibatch loss, fraction saturated and update size relative to the weights being moved.

@photo Two instruments display bars concentrated in different regions. | Read where the mass sits before interpreting one tall bar. Piles at both ends of tanh indicate many activations near the limits.

The animation shows measurements on the same starting batch. L1 and L2 give saturation percentages in the two hidden layers. Hold layer and checkpoint fixed when switching configurations in the dashboard.

@motion

## Ask what happened inside the network

Loss can fall at the output while an earlier layer’s weights barely move. Inspect a name model with a three-character window, four embedding coordinates, two hidden layers of 32 tanh units each and 27 output scores. We held the initial weight directions, names and minibatch indices fixed. Raw weights start with standard deviation 1. The scaled model uses fan-in scaling with gain 5/3 for its hidden layers and standard deviation 0.05 for its output weights.

Before the first update, batch loss was 11.432 for raw weights and 3.333 for scaled weights. Recall that a uniform guess costs about 3.296. In the second layer the share of activations above 0.97 in absolute value fell from about 69.5% to 9.2%. This compares two complete initialization recipes: both hidden and output scales changed.

## Read the forward and backward histograms

Select layer 2 at step zero. In the activation histogram, inspect the bars near both ends. Then switch to the gradient of loss with respect to the input of tanh. Each histogram represents 64 examples times 32 neurons. The horizontal axis is split into bins; bar height counts values in a bin. Gradient values outside the displayed range are pooled into the two edge bins so different settings share a common scale.

@lab Name-model training diagnostics

## Change one scale at a time

We retrained four configurations from matching weight directions. Either scale the hidden layers or leave them raw, and independently shrink the output scale or leave it raw. The table shows the first minibatch at seed 41, before any update.

| Hidden scale | Output scale | Batch loss | Layer 2 saturated |
|---|---|---:|---:|
| Raw | Raw | 11.432 | 69.5% |
| Raw | Small | 3.366 | 69.5% |
| Scaled | Raw | 9.269 | 9.2% |
| Scaled | Small | 3.333 | 9.2% |

```python
from pathlib import Path
import torch
import torch.nn.functional as F
from bigram_lab import split_names
from context_lab import dataset
from norm_lab import NameModel

words = Path("names.txt").read_text(encoding="utf8").splitlines()
x, y = dataset(split_names(words)[0], 3)
ids = torch.randint(len(y), (64,), generator=torch.Generator().manual_seed(73))
for output_scale in (1.0, .05):
    model = NameModel("raw", seed=41)
    with torch.no_grad():
        model.out.weight.mul_(output_scale)
    trace = []
    scores = model(x[ids], trace)
    sat = (trace[1][1].abs() > .97).float().mean()
    print(round(F.cross_entropy(scores, y[ids]).item(), 3), round(sat.item(), 3))
```

Shrinking only the output slashed loss while leaving layer-two saturation intact. The output lies downstream of that layer in the forward pass. The code below reproduces this pair on the same batch. Run `python compare_scales.py` from the bundle for all four settings, three seeds and 800 updates.

## Read the update ratio alongside a second measure

The standard-deviation ratio captures variation in the update. Try an update that is identical for every weight. Its spread is zero although every weight moves. Now compare the norm of the update with the norm of the weight vector.

```python
import torch

w = torch.tensor([-2., -1., 1., 2.])
delta = torch.full_like(w, .1)
spread_ratio = delta.std(correction=0) / w.std(correction=0)
norm_ratio = delta.norm() / w.norm()
print(round(spread_ratio.item(), 4), round(norm_ratio.item(), 4))
```

The first ratio is zero and the second is positive. Logging both helps expose a common shift; then inspect the affected layer. Our training comparisons hold optimizer and learning rate fixed, making these readings comparable across configurations.

For the historical motivation for tracing activations and gradients layer by layer, see [Glorot and Bengio](https://proceedings.mlr.press/v9/glorot10a.html).

**Check your understanding** · If shrinking the output makes first-batch loss fall, what further evidence would show that the first layer learns faster?

<details><summary>Read the reasoning</summary>

Measure gradients and weight updates in the first layer across multiple batches. Evaluate on held-out names with a fixed protocol. A favorable first batch cannot establish subsequent learning speed.

</details>

## Compare an update with the weights it changes

\[
R=\frac{\operatorname{std}(\Delta W)}{\operatorname{std}(W)},\qquad
\Delta W=-\eta\,\nabla_W L
\]

If weights have standard deviation 0.2, their gradients have standard deviation 0.01 and the SGD rate is 0.08, the ratio is 0.004. Track it across layers and time instead of treating one number as an optimum. Gradients may be small because loss is averaged over the batch; interpret them together with the weight scale and step size. Validation loss averages every transition in the held-out validation names, whereas minibatch loss and the update ratio are measured on the next batch after the selected number of updates. At the final checkpoint the ratio describes the proposed next step.

```python
import torch

w = torch.tensor([-0.2, 0.2])
grad = torch.tensor([-0.01, 0.01])
update = -0.08 * grad
print((update.std(correction=0) / w.std(correction=0)).item())  # 0.004
```

These checkpoints are measurements from actual training. To reproduce them, extract the lab archive, install PyTorch and run `python norm_lab.py`. In [article 5](/articles/batch-normalization/normalize/) we will set the preactivation scale using the batch itself. Then return to this dashboard and compare the run with normalization enabled.
