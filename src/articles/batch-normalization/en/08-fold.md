# Fold two layers and check the result

Turn a linear layer and frozen normalization into one layer, then return to the whole model’s performance.

<h2 id="worked-example">Can we remove a trained layer and preserve its answer?</h2>

Imagine a pair of instruments in series. The first weighs the input and the second recalibrates the pointer. Once the calibration is locked, the first dial can be regraduated to show the final reading directly. We will do this after training and check the value entering the activation on both paths.

@photo Two parallel instrument paths, one with two modules and one with a single integrated module. | Agreement on several inputs is the test. Combining the transforms requires fixed statistics, scale and shift.

Follow the output across three inputs. The bars change together because we equate two algebraic transforms. Keep tanh after the result. Moving normalization across a nonlinearity would require a different argument.

@motion

## Write the inference path on one line

Now take a linear layer followed by evaluation-mode normalization, then tanh. With mean, variance, gamma and beta fixed, we can absorb normalization into the preceding weights and bias. Follow a neuron with weights 2 and −1 and bias 1. At input (3, 1) its sum is 6. With stored mean 3, variance 4, gamma 2 and beta −0.5, the output just before tanh is about 2.5.

\[
s=\frac{\gamma}{\sqrt{v_{\rm run}+\epsilon}},\qquad
W'=sW,\qquad b'=s(b-\mu_{\rm run})+\beta
\]

## Compare both paths on the same input

On the first path multiply and add, then normalize. On the second use the folded weights and bias. Change the inputs and gamma, including a negative value, and read the numerical difference between the paths. Folding works independently for each output channel. The nonlinear tanh still follows the resulting transform. During training the statistics depend on the batch peers, so one fixed pair of folded weights and bias cannot reproduce every training batch.

@lab Two paths, one prediction

## Verify a complete PyTorch layer

```python
import torch
import torch.nn.functional as F
from torch import nn
from norm_lab import fold

torch.manual_seed(7)
linear, bn = nn.Linear(2, 3), nn.BatchNorm1d(3)
training_batch = torch.randn(16, 2)
with torch.no_grad():
    bn(linear(training_batch))  # update running statistics
    bn.eval()
    x = torch.tensor([[3., 1.]])
    w, b = fold(linear, bn)
    a = bn(linear(x))
    merged = F.linear(x, w, b)
    print(torch.allclose(a, merged, atol=1e-6))  # True
```

Extract the downloadable lab archive beside your script to import `fold`. A PyTorch linear layer stores a row per output, so multiply each row by its own scale. Compare outputs before tanh first, where saturation cannot conceal a mismatch. Floating-point operation order can leave a tiny numerical difference.

## Test a negative channel and a switched-off channel

A simple check may pass even if you scale the wrong weight axis, particularly when every gamma is identical. Use three distinct channel scales. Make the first negative and the second zero, and remove the linear bias to exercise that case too.

```python
import torch
from torch import nn
import torch.nn.functional as F
from norm_lab import fold

torch.manual_seed(9)
layer = nn.Linear(4, 3, bias=False).double()
bn = nn.BatchNorm1d(3, eps=.01).double().eval()
with torch.no_grad():
    bn.running_mean.copy_(torch.tensor([1., -2., 3.]))
    bn.running_var.copy_(torch.tensor([.2, 3., 1.]))
    bn.weight.copy_(torch.tensor([-2., 0., .5]))
    bn.bias.copy_(torch.tensor([.3, .7, -.1], dtype=torch.float64))
    x = torch.randn(17, 4, dtype=torch.float64)
    w, b = fold(layer, bn)
    reference, merged = bn(layer(x)), F.linear(x, w, b)
    torch.testing.assert_close(reference, merged)
    assert torch.allclose(merged[:, 1], bn.bias[1].expand(17))
    print((reference - merged).abs().max().item())
```

The second channel always returns beta. Check the largest absolute difference before tanh because saturation can mask a large discrepancy upstream. This checks output equivalence. Measuring speed requires a separate benchmark on the intended hardware.

## Did output scaling or hidden scaling earn the gain?

Return to the comparison from article four. We fixed training names, minibatch indices and the SGD rate of 0.08, then evaluated after 800 updates. Values are validation nats per transition. Validation names were used for evaluation; the final test names played no role.

| Weight seed | All raw | Output only | Hidden only | Both scaled |
|---:|---:|---:|---:|---:|
| 17 | 2.8188 | 2.5659 | 2.5218 | 2.5197 |
| 41 | 2.8662 | 2.5432 | 2.5676 | 2.5349 |
| 83 | 3.0003 | 2.5703 | 2.5410 | 2.5386 |

```python
from statistics import mean

runs = {
    "raw": [2.8188, 2.8662, 3.0003],
    "output only": [2.5659, 2.5432, 2.5703],
    "hidden only": [2.5218, 2.5676, 2.5410],
    "both": [2.5197, 2.5349, 2.5386],
}
for recipe, values in runs.items():
    print(recipe, round(mean(values), 4))
```

Scaling both won in these three runs. The ordering of the two partial fixes changed across seeds. The dashboard shows a separate experiment adding BatchNorm to the scaled model at seed 41. Use `python compare_scales.py` for the table and `python norm_lab.py` for the dashboard. The observed gaps concern this architecture and training budget.

PyTorch provides a corresponding evaluation-mode fusion operation. [Linear–BatchNorm fusion reference](https://docs.pytorch.org/docs/stable/generated/torch.nn.utils.fusion.fuse_linear_bn_eval.html)

**Check your understanding** · If the two models match after tanh on one input, is that enough to sign off on the fold?

<details><summary>Read the reasoning</summary>

Vary inputs, channels and seeds. Compare preactivations and outputs in the same evaluation mode. The equivalence is algebraic; the tests catch implementation errors in weight orientation, bias and epsilon.

</details>

## Return to the names experiment

After 800 updates, validation loss was 2.866 with raw initialization, 2.535 with scaled initialization and 2.514 when BatchNorm was added to the scaled model. All three used learning rate 0.08, batches of 64, three-character contexts and the name split from lesson 3. These figures come from one seeded run. Select the second layer at step zero in the [training dashboard](/articles/batch-normalization/diagnose/#experiment), then compare it with step 800. Explain the result using two separate observations: what passed through the neurons and how well the model scored unseen validation names.
