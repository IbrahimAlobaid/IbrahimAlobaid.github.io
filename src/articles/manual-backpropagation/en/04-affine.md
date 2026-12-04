# Reverse broadcasting by adding contributions

Trace a whole batch of gradients back to one gamma and beta per feature.

<h2 id="worked-example">One adjustment changes a whole batch</h2>

Imagine three gauges reading the same feature in three names. All use one learned offset and one learned scale. A small offset change moves all three readings equally. A scale change has opposite effects on a negative and a positive standardized value.

@photo Three gauge faces mounted on a common adjustment shaft. | The shared shaft represents one parameter. Add its effect across all three gauges to measure sensitivity of the total reading.

Read the three incoming signals. Before revealing the result, predict which parameter gets the larger derivative and account for the negative standardized value in the first row.

@motion

## Where did the example dimension go?

Batch normalization produced one standardized value for every example and feature. We multiplied each column by its own gamma and added that column’s beta. Python allowed this even though the input is 3 by 2 and gamma and beta are vectors of length two. Broadcasting made each parameter available to three examples. On the way back those three contributions must arrive in one entry.

\[
U_{ij}=\gamma_j N_{ij}+\beta_j
\]
\[
\bar\beta_j=\sum_i\bar U_{ij},\qquad
\bar\gamma_j=\sum_i N_{ij}\bar U_{ij},\qquad
\bar N_{ij}=\gamma_j\bar U_{ij}
\]

## Check one whole channel by hand

Try one channel with standardized values −1, 0 and 1 and incoming signals 2, 3 and 5. Beta’s gradient is 10. Gamma’s is −2 + 0 + 5, or 3. If gamma is 2, the gradients sent to the three standardized inputs are 4, 6 and 10. One parameter gradient and three input gradients answer different questions. Select `gamma` and `beta` in the lab to inspect them on the actual character batch.

@lab One parameter for three rows

## Which axes reduce in a sequence?

If we keep the character-position axis, the input has three dimensions representing batch, position and feature. We want one offset per feature. Addition broadcasts it across batch and position, so these are precisely the axes along which signals return.

```python
import torch

x = torch.arange(24.).reshape(2, 3, 4)
beta = torch.zeros(4, requires_grad=True)
incoming = (x % 5) - 2
loss = ((x + beta) * incoming).sum()
(g,) = torch.autograd.grad(loss, beta)
torch.testing.assert_close(g, incoming.sum(dim=(0, 1)))
print(g.tolist())
```

The result has four entries, each summing six uses of that feature. Check the shape before summing numbers. Reducing the feature axis can accidentally give a plausible shape when two axis lengths happen to match.

## A scale gradient can be zero

Suppose every row sends the same signal and the standardized inputs balance around zero. Their contributions to the scale cancel. The offset still has an effect. Test this with values you can add in your head.

```python
import torch

n = torch.tensor([-1., 0., 1.])
signal = torch.tensor([3., 3., 3.])
gamma = torch.tensor(2., requires_grad=True)
beta = torch.tensor(0., requires_grad=True)
loss = ((gamma * n + beta) * signal).sum()
dg, db = torch.autograd.grad(loss, (gamma, beta))
print(dg.item(), db.item())  # 0.0 9.0
```

The scale derivative is zero and the offset derivative is nine. Change the signal in just the first row and the cancellation disappears. This distinguishes a disconnected parameter from a connected one whose contributions cancel on this batch.

For axis alignment and singleton dimensions, see [PyTorch’s broadcasting semantics](https://docs.pytorch.org/docs/stable/notes/broadcasting.html).

**Check your understanding** · Suppose each position has its own offset for each feature. Which axis would you reduce?

<details><summary>Read the reasoning</summary>

The parameter shape is now (position, feature). Only batch examples share it. Sum over the batch axis to recover the shape of the parameter.

</details>

## Follow another product inside normalization

A standardized value was the centered input multiplied by the inverse standard deviation. That inverse is also shared across the channel’s examples. It receives the sum of centered inputs times their arriving signals. Meanwhile each centered input receives a direct contribution through multiplication. Keep this contribution; the variance path will add another in the next article.

\[
N_{ij}=D_{ij}r_j,\qquad \bar r_j=\sum_i D_{ij}\bar N_{ij}
\]

```python
import torch

x = torch.tensor([-1., 0., 1.])
up = torch.tensor([2., 3., 5.])
gamma = torch.tensor(2., requires_grad=True)
beta = torch.tensor(0., requires_grad=True)
loss = ((gamma*x + beta) * up).sum()
print([g.item() for g in torch.autograd.grad(loss, (gamma, beta))])
# [3.0, 10.0]
```

Multiplying the output by `up` and summing supplies a known upstream gradient. This is a convenient way to test a layer in isolation. Now follow [the mean and variance paths](/articles/manual-backpropagation/variance/).
