# Train with the gradients you derived

Take SGD steps and compare parameters and loss with an independently trained PyTorch run.

<h2 id="worked-example">Two training runs from a single point</h2>

Imagine two pens tracing a weight trajectory on the same sheet. The first follows our hand-derived gradients and the second uses automatic differentiation. Agreeing at the starting point is easy. The harder test asks for the next weight after every update, then evaluates the trained model on names it has never seen.

@photo Twin pens attached to a mechanism trace paths on a single sheet. | Give each pen its own copy of the weights. The first point at which their tracks diverge identifies an update worth investigating.

Start with the one-weight animation. After each update, put your finger on the new value before calculating the slope for the next step.

@motion

## Finish every gradient before moving any weight

Manual training needs a forward pass that saves intermediates and a reverse pass returning one gradient for each named parameter with its original shape. Compute all derivatives at the same weights. Updating W2 before using it to propagate into H mixes two network states in a single step. Once the gradient dictionary is complete, move each parameter against its gradient and recompute the next pass from scratch.

\[
\theta^{(t+1)}=\theta^{(t)}-\eta\,\nabla_\theta L(\theta^{(t)})
\]

## Compare two runs from identical initialization

Choose batch A, variance denominator B−1 and learning rate 0.25. The browser trains on the tiny batch using manual gradients, alongside an independent run computed with PyTorch autograd. After 40 updates training loss falls from about 1.326826 to 0.142039. Compare one entry of a weight, then inspect the maximum difference across all seven parameter tensors. Seeing two losses fall together is weaker evidence than matching the weights and their derivatives.

@lab Two runs from one initialization

## Run the updates in Python

```python
from backward_lab import initial, batch, manual, forward

p = initial()
X, y = batch("A")
for step in range(40):
    loss, g = manual(p, X, y, correction=1)
    p = {name: w - 0.25*g[name] for name, w in p.items()}
print(round(forward(p, X, y)["loss"].item(), 6))  # 0.142039
```

The `manual` function uses PyTorch tensor operations under `no_grad()`. We supply the chain and accumulation rules ourselves. In contrast, `oracle` builds a fresh graph from parameters with `requires_grad=True` and obtains gradients by automatic differentiation. Run `python backward_lab.py` to compare, or `python backward_lab.py --export` to regenerate the reference data used by the site.

## Compare states before an error gets hidden

Loss compresses the behavior of many weights into a single number. Two losses can look alike while their weights differ. Start an independent reference from the same initialization. At five checkpoints, measure the largest difference between corresponding coordinates across all seven parameter tensors.

```python
import torch
from backward_lab import initial, batch, manual, trajectory

p = initial()
x, y = batch("A")
ref = trajectory("A", 1, 0.25)
for step in range(41):
    if step in ref:
        other = ref[step]["p"]
        worst = max((w - w.new_tensor(other[k])).abs().max().item()
                    for k, w in p.items())
        print(step, worst)
    if step < 40:
        _, g = manual(p, x, y, 1)
        p = {k: w - 0.25 * g[k] for k, w in p.items()}
```

If the first update differs substantially, compare the derivatives at initialization. If those match, inspect the learning rate, order of updates and next batch. Keep the two trajectories independent. Copying reference weights back between steps would erase accumulated errors.

## Two mistakes can produce matching trajectories

Suppose a backward rule forgets to divide by batch size B. Every derivative is multiplied by B. If someone also shrinks the learning rate by that factor, the weights can look exactly right on a fixed-size batch. Comparing gradients before the update exposes the mismatch.

```python
w, true_grad, batch_size = 2.0, 0.5, 4
rate = 0.25
wrong_grad = batch_size * true_grad
correct_step = w - rate * true_grad
compensated_step = w - (rate / batch_size) * wrong_grad
assert correct_step == compensated_step and wrong_grad != true_grad
print(correct_step, compensated_step)
```

The updated weights agree exactly here although the derivatives differ. With varying batch sizes a fixed learning rate may no longer compensate. This is why we check derivatives, then trajectories, then prediction quality on held-out data.

For the update rule and its extensions, see [PyTorch’s SGD documentation](https://docs.pytorch.org/docs/stable/generated/torch.optim.SGD.html).

**Check your understanding** · The small-batch loss reached 0.142. Is the model now good at completing new names?

<details><summary>Read the reasoning</summary>

That number describes fitting three repeatedly visited examples. Measure performance separately on names excluded from training, splitting names before extracting contexts. The tiny batch tests the implementation. Held-out names test generalization.

</details>

## Transfer the experiment to the names file

The fixed batch checks the derivatives but does not test generalization. Extract the lesson archive and run `python backward_lab.py --names names.txt` to train a 27-symbol model with three-character contexts. It audits the first batch against autograd and takes 500 manual updates on minibatches of 64. It then calibrates normalization statistics on training contexts and freezes them for the validation names. The supplied run reached about 2.620 nats per validation transition. This is a different experiment from the tiny batch’s 0.142 training loss.
