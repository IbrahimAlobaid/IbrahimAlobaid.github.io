# How does a layer combine the context?

Trace the tensor shapes from a window of letters to 27 output scores.

<h2 id="worked-example">Can the network tell ab from ba?</h2>

Picture a patch panel with a red wire and a blue wire. Their colors tell you which signals arrived. Their sockets determine which weights will read each signal. Our model reuses one character table at every position, then routes each position to its own input slots.

@photo Ordered signal wires enter separate sockets on a brass patch panel. | Position is part of the calculation. Swapping slots changes which weight reads each vector.

Give a the scalar embedding 1 and b the embedding 3. A neuron reads twice the first entry minus the second. Its preactivation is −1 for ab and 5 for ba. If we had simply summed the embeddings, both orders would give 4. Step through the case where the same letter fills both sockets.

@motion

## Lay the vectors side by side

Trace a numerical example. Suppose the vectors in `emm` are `[1, 0]`, `[0, 2]` and `[0, 2]`. The layer sees `[1, 0, 0, 2, 0, 2]`. The order is preserved. Swapping `e` with the first `m` moves numbers into slots with different weights, even though all positions look up letters in the same table.

Give one neuron weight 1 on the first and fourth entries and zero elsewhere, with bias −1. Its weighted sum is `1 + 2 − 1 = 2`. The activation `tanh` compresses that to about 0.964. Connect its output to each of the 27 character scores, just as you connected neurons in the [lesson 1 layer lab](/articles/neural-networks/layers/#experiment).

\[
h=\tanh(xW_1+b_1),\qquad z=hW_2+b_2
\]

## Predict the size of each tensor

Call the window length k, the embedding dimension d and the number of hidden neurons H. Try three letters, two embedding dimensions and 32 hidden units. Each example now has six input features. Double only the batch size: twice as many examples pass through the network, but the parameter count is unchanged because they share the layer. Now double H and compare.

@lab Design the hidden layer

\[
\#\theta=27d+(kd)H+H+27H+27
\]


## Remove order while keeping the values fixed

Could a classifier that sees only the sum of these two embeddings tell ab from ba after enough training? The same numeric sum enters the same function, so its outputs must agree. Place the two embeddings in ordered slots and the layer regains a way to tell them apart.

```python
from math import tanh

embedding = {"a": 1.0, "b": 3.0}
for word in ("ab", "ba", "aa"):
    left, right = (embedding[c] for c in word)
    pooled = left + right
    ordered = 2 * left - right
    print(word, pooled, ordered, round(tanh(ordered), 3))
# ab 4.0 -1.0 -0.762
# ba 4.0  5.0  1.0  (rounded)
```

Having the capacity to distinguish two prefixes does not guarantee the training sample will teach it to do so. Equal learned weights on both slots can still erase order. Inspect the price of separate slots in the shape lab: with k=3, d=2 and H=32, the network has 1,169 parameters, of which 192 are first-layer input weights.

This positional readout follows the construction in [Bengio and colleagues’ neural language model](https://jmlr.org/papers/v3/bengio03a.html).

**Check your understanding** · How many parameters does a fourth position add if d=2 and H=32 stay fixed?

<details><summary>Read the reasoning</summary>

Two additional coordinates need 32 connections each, for 64 extra weights. The embedding table and output layer keep their shapes.

</details>

## Measure when the gradient fades inside the neuron

Scale the weights by 0.1, 1 and 10. Track two separate quantities: the activation and its local sensitivity. The derivative of tanh is one minus the squared activation.

```python
from math import tanh

x = [1.0, 3.0]
weights = [2.0, -1.0]
for scale in (0.1, 1.0, 10.0):
    z = sum(a * b * scale for a, b in zip(x, weights))
    activation = tanh(z)
    print(scale, round(activation, 4), round(1 - activation**2, 4))
```

In the middle case the sensitivity is about 0.42. At scale ten it rounds to 0.0000. This helps explain how a mistaken prediction can send a very small gradient back through a saturated unit.

## Keep the batch dimension separate

```python
import torch

emb = torch.arange(12.).reshape(2, 3, 2)
flat = emb.flatten(start_dim=1)
print(flat.tolist())  # [[0,1,2,3,4,5], [6,7,8,9,10,11]]
W1, b1 = torch.ones(6, 4), torch.zeros(4)
h = torch.tanh(flat @ W1 + b1)
print(tuple(h.shape))  # (2, 4)
```

The call `flatten(1)` merges position and coordinate dimensions while preserving the batch dimension. The operator `@` multiplies matrices, and each row receives the same bias vector. For contiguous data, `view` can describe the new shape over the same storage. After a transpose, incompatible strides may prevent that view and `reshape` may need a copy. The output layer gives raw scores. In [the next article](/articles/character-context/objective/) we will turn them into probabilities we can evaluate.
