# What does the normalization layer learn?

Adjust scale and shift, then see why changing one example can change another.

<h2 id="worked-example">Two controls change what the activation receives</h2>

Once a feature has a center and a unit, the network can learn where to place its signal and how far to spread it. Imagine one knob increasing the gap between marks and another lifting all marks together. The first corresponds to gamma and the second to beta. Each feature gets its own learned pair.

@photo Two adjustment knobs fitted to one measuring instrument. | The two controls separate the effect of changing the span from the effect of shifting the center.

The animation uses three illustrative standardized values. Watch their order when gamma turns negative. At gamma zero the spread collapses and the gradient route back into this input temporarily closes.

@motion

## Let the network choose a scale

After standardization, a tanh layer may need a narrower spread or a different operating center. Give each feature a learned multiplier called gamma and a learned offset called beta. They usually start at 1 and 0. A negative gamma reverses the order of values, and a zero gamma makes this channel output beta for every example.

\[
u_i=\gamma\hat z_i+\beta,\qquad h_i=\tanh(u_i)
\]

## Change the peers of a fixed example

Fix the first example at 4 and choose peers 2 and 6. The example lies at the batch mean, so its standardized value is zero. Switch the peers to 4 and 8. The mean becomes 16/3, and the same example moves to a standardized value near −0.707. With gamma 2 and beta 1 its input to tanh is now about −0.414. The example and linear weights have stayed fixed.

@lab Affine parameters and batch peers

Try adding the same bias to all three inputs. Their mean rises by the same amount, leaving differences and variance unchanged. This is why a linear layer directly before BatchNorm can omit its bias when designing a model; beta supplies the shift after normalization. Later we will see why altering a trained layer for inference also requires accounting for its stored statistics.

## Can a channel with zero gamma begin learning again?

Set gamma to zero for one pass. Every example gets the same output, yet the loss derivative with respect to gamma can survive. Use a loss that compares the last example with the first so the ends receive different learning signals.

```python
import torch

x = torch.tensor([-2., 0., 2.], requires_grad=True)
gamma = torch.tensor(0., requires_grad=True)
z = (x - x.mean()) / (x.var(correction=0) + 1e-5).sqrt()
out = gamma * z + 1
dx, dg = torch.autograd.grad(out[-1] - out[0], (x, gamma))
assert torch.count_nonzero(dx) == 0 and dg.item() > 0
print(dx.tolist(), round(dg.item(), 3))
```

The input gradient is zero on this pass, while the optimizer can still move gamma using its gradient. With the sum of outputs as loss, the centered values would cancel in gamma's derivative. Choosing a loss is part of designing a diagnostic.

## Measure what a batch neighbor does to your prediction

Keep the first example fixed at four and slightly vary another example. A centered difference estimates the sensitivity of the first output to that change. The connection passes through the shared mean and variance even when the linear operation processes examples separately.

```python
from math import sqrt
from statistics import mean, pvariance

def first(peer):
    values = [4., peer, 8.]
    return (values[0] - mean(values)) / sqrt(pvariance(values) + 1e-5)

h = 1e-4
sensitivity = (first(4 + h) - first(4 - h)) / (2 * h)
print(round(sensitivity, 4))
```

The derivative is nonzero for this batch. With frozen statistics at inference it becomes zero if the rest of the network processes each row independently.

The original paper motivated the method through changing layer-input distributions. Santurkar and colleagues investigated optimization smoothness and gradient stability as an explanation. Our forward calculation alone cannot establish why training improves. [Original paper](https://proceedings.mlr.press/v37/ioffe15.html) · [Optimization study](https://arxiv.org/abs/1805.11604)

**Check your understanding** · Can the training output detect a common additive shift applied to every example while gamma and beta stay fixed?

<details><summary>Read the reasoning</summary>

Mathematically the centered differences and variance stay fixed. Evaluation can expose that shift because the frozen record does not move with it.

</details>

## Trace the two parameter gradients

\[
\frac{\partial L}{\partial\beta}=\sum_i g_i,\qquad
\frac{\partial L}{\partial\gamma}=\sum_i g_i\hat z_i
\]

Here g is the gradient arriving at the affine output before tanh and already includes any averaging used in the loss. Beta adds across all examples, so its gradient sums their contributions. Gamma weights each contribution by its standardized input. A prediction can even have a nonzero derivative with respect to another example’s input because the examples share mean and variance.

```python
import torch

z = torch.tensor([4., 4., 8.], requires_grad=True)
gamma = torch.tensor(2., requires_grad=True)
beta = torch.tensor(1., requires_grad=True)
zhat = (z - z.mean()) / (z.var(correction=0) + 1e-5).sqrt()
u = gamma * zhat + beta
u[0].backward()
print(gamma.grad.item(), beta.grad.item())  # about -0.707, 1
print(z.grad.tolist())  # peers also contribute
```

If tomorrow’s prediction is for a single name, where will its mean and variance come from? Next, [keep a record of training batches](/articles/batch-normalization/inference/).
