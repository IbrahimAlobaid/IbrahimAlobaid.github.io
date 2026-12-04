# One weight hears from every example

Differentiate a linear layer and pass its signal backward through tanh.

<h2 id="worked-example">How do two examples share a weight?</h2>

The same letter occurs in two names. Raising a weight helps the prediction in one name and hurts it in the other. Which way should training go? In a linear layer each example’s incoming signal is weighted by the input that used the weight, then summed. Both magnitude and sign matter.

@photo Three sliding inputs intersect a set of vertical and horizontal brass rods. | Trace one input across several columns, then collect the connections that meet at one shared weight.

The animation isolates one weight and two example rows. Work out the second row’s signed contribution before revealing their total.

@motion

## Start with one weight before writing a matrix

The output layer takes two activations per example and produces four scores. Change the weight from hidden unit zero to letter b. The score of b changes for each example in proportion to that unit’s activation. Multiply each activation by the signal arriving from the b score for the same example, then add across examples. This derives one weight gradient without memorizing a matrix identity.

\[
Z=HW_2+b_2,\qquad
\bar W_{2,kj}=\sum_i H_{ik}\bar Z_{ij}
\]

## Follow the shapes and the bias

H has shape 3 by 2 and the gradient of Z is 3 by 4. Transposing H puts the example dimension inside the product so it is summed out, leaving a 2-by-4 weight gradient. In the other direction, each hidden unit collects signals from four outputs weighted by its connections. A bias was added to every row, so sum over rows. The loss already supplied the batch averaging factor.

\[
\bar W_2=H^\top\bar Z,\qquad \bar H=\bar Z W_2^\top,\qquad
\bar b_2=\sum_i\bar Z_{i,:}
\]

@lab Output layer gradients

## Test an entire matrix direction

Check a transpose by changing the weights in a known direction. Compare the output’s measured response with the inner product of the weight gradient and that direction. Two input features and three outputs give the axes different lengths, exposing some transpose errors immediately.

```python
import torch

x = torch.tensor([[2., 1.], [-1., 3.]])
u = torch.tensor([[1., 0., -2.], [2., 3., 1.]])
direction = torch.tensor([[1., 2., 0.], [0., -1., 3.]])
output_change = (u * (x @ direction)).sum()
gradient = x.T @ u
torch.testing.assert_close(output_change, (gradient * direction).sum())
print(output_change.item())
```

Both sides answer the same question. If the weights move in this direction, how fast does the output reading weighted by U change? The layer is linear in its weights, so even a full step gives the exact change here.

## How much signal gets through tanh?

Two units can receive equal upstream signals while one input is near zero and the other is far away. Compute the derivative from the saved output. This separates the effect of saturation from the effect of the weights.

```python
import torch

z = torch.tensor([0., 1., 3.], requires_grad=True)
h = torch.tanh(z)
(g,) = torch.autograd.grad(h.sum(), z)
torch.testing.assert_close(g, 1 - h.detach().square())
print(g.tolist())
```

All of the signal passes at zero. Only about 0.01 of it passes at 3. If the output gradient is large but the input gradient is tiny, inspect the activation values before changing the learning rate.

Check the weight-axis convention in [PyTorch’s definition of Linear](https://docs.pytorch.org/docs/stable/generated/torch.nn.Linear.html).

**Check your understanding** · Does our matrix formula carry over verbatim to nn.Linear?

<details><summary>Read the reasoning</summary>

We store input features first and output features second, and write X @ W. The library stores one row per output feature and multiplies the input by the transposed weight. Track the meaning of each axis before transferring a formula.

</details>

## Reverse the local activation

H equals tanh(U). Its saved output from the forward pass supplies the square in each local derivative. Within one row, saturation can strongly attenuate one unit while another passes most of its gradient. Select `h` then `u` and watch the same coordinate. Revisit the [saturation curve](/articles/batch-normalization/saturation/#experiment) to see the slope behind that change.

\[
\bar U=\bar H\odot(1-H^2)
\]

```python
import torch
from backward_lab import initial, batch, forward, oracle

p = initial()
X, y = batch()
f = forward(p, X, y)
_, ref = oracle(p, X, y)
dW2 = f["h"].T @ ref["logits"]
dh = ref["logits"] @ p["W2"].T
du = dh * (1 - f["h"].square())
print(torch.allclose(dW2, ref["W2"]), torch.allclose(du, ref["u"]))
```

Place the supplied `backward_lab.py` beside your script and install PyTorch. This snippet borrows the incoming signal from the reference to isolate the layer under test. The browser’s manual calculation starts at the loss and follows the whole chain. Next, [unpack broadcasting](/articles/manual-backpropagation/affine/).
