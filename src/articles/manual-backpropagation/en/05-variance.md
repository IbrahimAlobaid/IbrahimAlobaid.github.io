# Back through the batch mean and variance

Add the two centering paths and compare the expanded and compact BatchNorm derivatives.

<h2 id="worked-example">What happens to the neighbours when one example moves?</h2>

Take three readings of one feature. Increasing the first reading shifts the mean and changes the distance to that mean even for the two examples you never touched. It also changes the scale used in division. Differentiating a normalized row therefore requires accounting for the rest of the batch.

@photo Three linked gauges balance above one shared scale. | The shared scale plays the role of the mean and variance that link all rows during training.

The diagram uses a batch small enough to calculate the sum of squared deviations by hand. Choose the denominator before the reverse pass so the numerical test and derivative refer to the same function.

@motion

## Draw both paths out of the centered value

The centered value D is used twice. It multiplies the inverse standard deviation r to produce N, and its square contributes to the variance v that determines r. Multiplying the incoming signal by r accounts for just one path. Work on one channel at a time and repeat independently for each column. Let B be the batch size and m the variance denominator. Lesson 4 used B. This lab starts at B−1 to expose the sample-variance variant; you can compare both conventions.

\[
D_i=z_i-\mu,\qquad v=\frac{\sum_i D_i^2}{m},\qquad r=(v+\epsilon)^{-1/2}
\]

## Add the contributions before reversing the mean

Call the signal arriving at the standardized values Q. From the previous article the gradient of r is the sum of Q times D. Reversing the power −1/2 gives the factor −r³/2. Divide the variance gradient by m to reach each squared deviation, then multiply by 2D to reverse the square. Add this branch to the direct multiplication path.

\[
\bar v=-\tfrac12 r^3\bar r,\qquad
\bar D_i=rQ_i+2D_i\bar v/m
\]
\[
\bar\mu=-\sum_i\bar D_i,\qquad \bar z_i=\bar D_i+\bar\mu/B
\]

The mean path always divides by B because it averaged all examples, even when variance divides by B−1. Changing the correction recalculates both the forward pass and its reference. To isolate a subtler mistake, select “wrong backward divisor”: the forward computation stays fixed and only the reverse variance term uses the wrong denominator.

@lab Two paths through normalization

## Test a common shift

Add the same number to every row and the mean increases by exactly that number. Centered values and outputs stay fixed. The derivatives with respect to all inputs of one feature must therefore sum to approximately zero, even when different rows receive different signals.

```python
import torch

x = torch.tensor([2., 4., 6.], dtype=torch.float64, requires_grad=True)
def normalize(v):
    return (v - v.mean()) / (v.var(correction=0) + 1e-5).sqrt()

torch.testing.assert_close(normalize(x), normalize(x + 17))
signal = torch.tensor([1., -2., 4.], dtype=x.dtype)
(g,) = torch.autograd.grad(normalize(x), x, grad_outputs=signal)
print(g.sum().item())  # approximately zero
```

Try a large shift and inspect the gradient sum. This check works with either variance divisor used consistently throughout the computation. An incorrect derivative that happens to preserve the sum can pass it too.

## Why does a small response survive along the scaling direction?

Double every deviation from the mean. Without the small constant added to variance, normalization cancels a positive rescaling exactly. With that constant the result changes slightly. Send an upstream signal equal to the saved normalized output and measure what survives.

```python
import torch

z = torch.tensor([2., 4., 6.], dtype=torch.float64, requires_grad=True)
eps = 0.1
v = z.var(correction=0)
r = (v + eps).rsqrt()
n = (z - z.mean()) * r
(g,) = torch.autograd.grad(n, z, grad_outputs=n.detach())
torch.testing.assert_close(g, r * n * eps / (v + eps))
print(g.tolist())
```

A deliberately visible epsilon makes the effect easier to inspect. Try 1e-5 to shrink it. PyTorch BatchNorm1d uses uncorrected batch variance for training normalization and a corrected estimate to update its running variance.

See the layer derivation in [Ioffe and Szegedy](https://proceedings.mlr.press/v37/ioffe15.html) and the two variance conventions in [PyTorch’s BatchNorm1d documentation](https://docs.pytorch.org/docs/stable/generated/torch.nn.BatchNorm1d.html).

**Check your understanding** · Why is checking the gradient of the offset b1 insufficient to verify the divisor?

<details><summary>Read the reasoning</summary>

Subtracting the mean removes a common shift, so that derivative can remain near zero even with the wrong divisor. Check a weight that changes different rows by different amounts, such as an entry in W1, against the same forward function.

</details>

## Condense the rule and check an invariant

\[
\mu_Q=\frac{1}{B}\sum_j Q_j,\qquad s_Q=\frac{1}{m}\sum_j Q_j N_j,\qquad \bar z_i=r(Q_i-\mu_Q-N_i s_Q)
\]

Substitute the previous lines and use the fact that D sums to zero to obtain the compact rule. Adding a constant to every input of a channel cancels during centering, so the gradients of z should sum to approximately zero. This is a useful check, but even the wrong divisor can pass it. Compare every entry with the reference. Bessel’s correction gives an unbiased variance estimate for independent, identically distributed samples; the chosen forward definition determines its derivative.

```python
import torch
from backward_lab import initial, batch, forward, oracle

p = initial()
X, y = batch()
for c in (0, 1):
    f = forward(p, X, y, correction=c)
    _, ref = oracle(p, X, y, correction=c)
    q, N = ref["norm"], f["norm"]
    dz = f["inv"] * (q - q.mean(0) - N*(q*N).sum(0)/(len(y)-c))
    print(c, (dz - ref["z"]).abs().max().item())
```

Once we recover the gradient of z, only [a linear layer and a lookup](/articles/manual-backpropagation/lookup/) stand between it and the character table.
