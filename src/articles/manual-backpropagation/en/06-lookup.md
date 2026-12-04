# Return the gradient to a repeated character

Undo a reshape, then add every lookup contribution to the right embedding row.

<h2 id="worked-example">A letter keeps the same address every time it appears</h2>

Think of an embedding table as drawers of printer’s type. Visit the same drawer at the start and end of a name and you retrieve the same vector each time. On the way back the drawer receives different messages because the positions played different roles in the prediction. What value should we write there?

@photo Several threads from different positions meet at one drawer in a type case. | The drawer’s address identifies the vector that was read. The threads count the contributions that must be collected on the return trip.

Three contributions revisit the same letter in the animation. Reorder their addition on paper. The total stays the same, while keeping just the last visit makes the result depend on reading order.

@motion

## Reverse the first linear layer and restore the shape

Each example contained two characters and each character had two coordinates. We placed those four numbers side by side before multiplying by W1. Pass the gradient of z through the linear layer using the same rules as for the output. This produces a 3-by-4 gradient for the flat input. Restore its 3-by-2-by-2 shape. Keep the value order: this reshape neither mixes signals nor introduces weights.

\[
\bar W_1=F^\top\bar z,\qquad
\bar F=\bar z W_1^\top
\]

## Add every visit into the character’s row

Batch A reads `.a`, `aa` and `ab`. The character a appears four times: in the second slot of the first example, both slots of the second and the first slot of the third. Coordinate zero of a is one shared parameter across all four visits. Add the four position gradients to it. Character c never occurs in this batch’s inputs, so its embedding row has zero gradient, even though c as an output option can affect another layer.

\[
\bar C_{v,d}=\sum_{i,k:X_{ik}=v}\bar E_{i,k,d}
\]

Choose `C` and coordinate `[1,0]`. With correction 1 you should see approximately −0.574466. Switch from summing to keeping the last visit. Both results have the right shape, but one drops three contributions. Inspect the visit list to see which value survives.

@lab Embedding lookup contributions

## Write a lookup as a matrix product

Give every position a row with a one in its letter’s column and zeros elsewhere. Multiplying this indicator matrix by the table retrieves the vectors. On the way back the transpose gathers contributions from every position that visited the same letter. This is a transparent check for a small vocabulary.

```python
import torch
from torch.nn.functional import one_hot

ids = torch.tensor([1, 1, 2, 1])
incoming = torch.tensor([[2., 1.], [-3., 4.], [5., 0.], [4., -2.]])
indicator = one_hot(ids, num_classes=3).to(incoming.dtype)
rows = torch.zeros(3, 2).index_add_(0, ids, incoming)
torch.testing.assert_close(rows, indicator.T @ incoming)
print(rows.tolist())
```

The two calculations give the same rows. Row zero stays empty because no position read it. For a large vocabulary, storing a single index per position and adding directly avoids allocating all those zeros.

## What changes if you divide by the number of visits?

PyTorch offers an option that divides an embedding row’s gradient by its index frequency in the batch. This can be an intentional training choice. When comparing it with the usual derivative of a table read, remember that you changed how frequent letters are updated.

```python
import torch

ids = torch.tensor([1, 1, 2])
signal = torch.tensor([2., 4., 5.])
for scale in (False, True):
    table = torch.nn.Embedding(3, 1, scale_grad_by_freq=scale)
    loss = (table(ids).squeeze(1) * signal).sum()
    (g,) = torch.autograd.grad(loss, table.weight)
    print(scale, g.flatten().tolist())
```

The row used twice gets six under ordinary accumulation and three with frequency scaling. The row used once gets five either way. Our lab uses ordinary summation.

See the definition of [index_add_](https://docs.pytorch.org/docs/stable/generated/torch.Tensor.index_add_.html) and the index-frequency option in [Embedding](https://docs.pytorch.org/docs/stable/generated/torch.nn.Embedding.html).

**Check your understanding** · If a letter’s input row is unused, does its output score also lose its gradient?

<details><summary>Read the reasoning</summary>

Its output column can still receive a signal from softmax even when the letter never appears in the input contexts. Our model has separate input and output parameters, each connected to the loss by a different path.

</details>

## Implement indexed addition two ways

```python
import torch
from backward_lab import initial, batch, oracle

p = initial()
X, y = batch()
_, ref = oracle(p, X, y)
dE = ref["emb"]
loop = torch.zeros_like(p["C"])
for i, row in enumerate(X):
    for k, token in enumerate(row):
        loop[token] += dE[i, k]
fast = torch.zeros_like(loop)
fast.index_add_(0, X.flatten(), dE.flatten(0, 1))
print(torch.allclose(loop, ref["C"]), torch.allclose(fast, loop))
```

The `index_add_` operation adds rows even when indices repeat. The integer indices choose rows; the learnable values are the contents of those rows. We now have gradients for every parameter. Before taking a training step, [test one weight independently](/articles/manual-backpropagation/check/).
