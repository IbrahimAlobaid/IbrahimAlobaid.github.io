# Normalize a batch by hand

Compute one column’s mean and variance, then trace centering and scaling for each example.

<h2 id="worked-example">Move the zero point, then choose the unit</h2>

Place three readings on a ruler. Move its zero to their mean and the gaps between the marks stay the same. Measure the resulting offsets in units of standard deviation and features with different scales become easier to compare. Each feature gets its own ruler during batch normalization.

@photo Three markers on a brass rail beside a movable measuring scale. | Moving the origin corresponds to subtracting the mean. Changing the spacing of the scale corresponds to dividing by the adjusted standard deviation.

Watch three positive bars become signed offsets on either side of zero. We calculate two statistics for one feature across the examples. Pay attention to the axis. Subtracting the mean of each row would answer a different question.

@motion

## Start with one feature and three examples

One feature of a linear layer produces 2, 4 and 6 across three examples. Their mean is 4. Subtracting 4 gives −2, 0 and 2. Squaring these differences gives 4, 0 and 4; their mean is 8/3. This is the variance used for normalization in the training forward pass. The squares help determine the denominator. For the division, return to the original signed differences. If a matrix has multiple features, repeat the calculation separately for each column.

\[
\mu_B=\frac1B\sum_i z_i,\qquad
v_B=\frac1B\sum_i(z_i-\mu_B)^2
\]

## Divide by standard deviation

Variance has squared units. Taking a square root makes the denominator’s units match the numerator’s. Add a small positive epsilon inside that root so the denominator stays positive even when every example has the same value. With a small epsilon our example gives approximately −1.225, 0 and 1.225. The result has mean zero and variance equal to the batch variance divided by the batch variance plus epsilon.

\[
\hat z_i=\frac{z_i-\mu_B}{\sqrt{v_B+\epsilon}},\qquad
\operatorname{Var}(\hat z)=\frac{v_B}{v_B+\epsilon}
\]

Advance through subtraction, squaring and division. Try the second column, which contains 10 in every row, then increase epsilon on the first column. Predict the output variance before reading it.

@lab From raw column to normalized column

## Test an almost constant feature

Why put epsilon inside the square root? Use three very close values and vary epsilon alone. When variance is tiny relative to epsilon, the extra term prevents tiny differences from becoming a high-variance signal. A perfectly constant column centers to zero.

```python
import torch

x = torch.tensor([1., 1.00001, .99999], dtype=torch.float64)
v = x.var(correction=0)
for eps in (1e-12, 1e-8, 1e-5):
    out = (x - x.mean()) / (v + eps).sqrt()
    theory = v / (v + eps)
    assert torch.allclose(out.var(correction=0), theory)
    print(eps, round(theory.item(), 6))
```

Compare measured output variance against the predicted value. Placing epsilon outside the square root gives a different transformation. This test uses double precision so the original small differences are represented accurately.

## Do two small batches give the same result as one large one?

Split four values into two groups and normalize each group separately. Compare this with normalizing all four together. Both results may have mean close to zero while the same example occupies very different positions relative to its peers.

```python
from statistics import mean, pvariance
from math import sqrt

def normalize(values):
    center = mean(values)
    scale = sqrt(pvariance(values) + 1e-5)
    return [(v - center) / scale for v in values]

x = [0, 2, 8, 10]
small = normalize(x[:2]) + normalize(x[2:])
large = normalize(x)
print(round(small[1], 3), round(large[1], 3))
```

Value two is the largest member of the first small batch but below the mean of the large one. Accumulating gradients over microbatches can enlarge an optimizer update without pooling their BatchNorm forward-pass statistics.

The original paper defines minibatch standardization followed by the learned affine transform. [Ioffe and Szegedy, ICML](https://proceedings.mlr.press/v37/ioffe15.html)

**Check your understanding** · What does a constant column produce during training after normalization, scale and shift?

<details><summary>Read the reasoning</summary>

Every standardized input is zero. Scaling keeps it zero and shifting produces beta. Evaluation can differ because it reads statistics collected earlier.

</details>

## Verify the reduction axis

```python
import torch

z = torch.tensor([[2., 10.], [4., 10.], [6., 10.]])
mean = z.mean(dim=0, keepdim=True)
var = z.var(dim=0, correction=0, keepdim=True)
normalized = (z - mean) / (var + 1e-5).sqrt()
print(mean.tolist(), var.tolist())
print(normalized.round(decimals=3).tolist())
```

The option `dim=0` reduces across examples. Keeping the dimension leaves one row of means so each value uses its own column’s statistics. We choose `correction=0` to divide by the number of examples in this pass, matching the standardization step in BatchNorm. The model still needs to choose a suitable scale for each feature. That is the job of [the two parameters in article 6](/articles/batch-normalization/affine/). [Batch normalization paper](https://proceedings.mlr.press/v37/ioffe15.html)
