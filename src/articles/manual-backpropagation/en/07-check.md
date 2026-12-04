# Test a derivative by nudging one weight

Compare a manual derivative, a PyTorch gradient and an estimate from two forward passes.

<h2 id="worked-example">How can we test the computation from outside the graph?</h2>

If someone hands you a network gradient without its derivation, ask how much the loss should change when the weights move a little. Choose a direction, get a prediction from the gradient, then measure loss on either side. Start with one weight before attaching the instrument to all thirty-four coordinates at once.

@photo Two measuring tips sit above a curve at a screw-adjustable distance. | The probes represent weights displaced equal distances on either side of the original weight. Their height difference measures the loss change.

Calibrate first on a cubic with a known slope. Watch how truncation error changes as the interval narrows, then try the network in the lab.

@motion

## Run two forward passes from the same point

Pick one number in W2, such as entry `[0,2]`. Add a small amount and compute loss, then subtract that amount from the original value and compute loss again. Restore the weight. Keep the batch, targets and variance correction fixed, and recompute statistics that depend on weights inside each forward pass. The slope between those two points independently estimates the derivative at their center.

\[
g_{\rm FD}=\frac{L(w+\delta)-L(w-\delta)}{2\delta}
\]

## Change the step and read all three estimates

For batch A with correction 1, the derivative for `W2[0,2]` is about −0.203409. Start with step 0.1, then try 0.00001. A large step includes appreciable curvature. An extremely small one subtracts two losses barely distinguishable in floating-point arithmetic. Also try `b1[0]`: normalization cancels that common shift, so the slope should be near zero. Absolute error is more informative here than a ratio with a tiny denominator.

@lab Central difference checker

## Four directions across seven tensors

Fix batch A and variance correction 1. Test our derivative and three deliberately wrong rules. The first number compares every coordinate with PyTorch. The second is the largest error between predicted and measured changes along four random unit directions. Fixed seeds make the readings reproducible.

```python
from backward_lab import initial, batch, oracle
from audit_gradients import candidates, direction, directional_error

p = initial()
x, y = batch("A")
_, ref = oracle(p, x, y, 1)
for rule, g in candidates(p, x, y, 1).items():
    coord = max((g[k] - ref[k]).abs().max().item() for k in p)
    errors = [directional_error(p, x, y, 1, g, direction(p, s))
              for s in (11, 23, 37, 53)]
    print(rule, f"{coord:.3g}", f"{max(errors):.3g}")
```

The correct rule gives a worst coordinate error of 1.67×10⁻¹⁶ and a worst directional error of 4.33×10⁻¹¹. Omitting the mean gives 1.68 and 0.777, using the wrong variance divisor gives 0.0152 and 0.00889, and overwriting the embedding row gives 0.758 and 0.198. Switch to batch B before comparing readings. Sensitivity depends on which letters the examples visit.

## How can a valid check miss an error?

Suppose the difference between two proposed gradients is an excess on the first weight and an equal deficit on the second. Move the weights together by the same amount and their predictions agree. The example measures the component of the error visible along each test direction.

```python
import torch

error = torch.tensor([1., -1.], dtype=torch.float64)
for values in ([1., 1.], [1., -1.]):
    v = torch.tensor(values, dtype=error.dtype)
    v = v / v.norm()
    print(torch.dot(error, v).item())  # 0, then about 1.414
```

The first direction reports zero. The second reveals the error immediately. Use several directions for a quick check, then inspect coordinates to locate the faulty layer. Use double precision and hold the batch and all random choices fixed between evaluations.

For precision requirements and caveats at nondifferentiable points, see [PyTorch’s gradcheck notes](https://docs.pytorch.org/docs/stable/notes/gradcheck.html).

**Check your understanding** · Why not use the smallest representable step?

<details><summary>Read the reasoning</summary>

Subtracting almost identical losses loses significant digits. Sweep several step sizes and look for a region of agreement. Near zero inspect absolute error too, since dividing a small discrepancy by an even smaller reference can mislead.

</details>

## Use a numerical tolerance and keep the sign

\[
|g_{\rm hand}-g_{\rm ref}|\leq a+r|g_{\rm ref}|
\]

Use an absolute allowance a and a relative allowance r. Inspect the maximum difference over the tensor: one coordinate alone may be a zero that hides an error. If a check fails, trace backward from the loss until the first disagreeing node. Central differences are practical for checking selected weights because each coordinate costs two forward passes.

```python
from backward_lab import initial, batch, forward, manual, oracle

p = initial()
X, y = batch()
w, h = p["W2"], 1e-5
w0 = w[0, 2].item()
w[0, 2] = w0 + h
up = forward(p, X, y)["loss"].item()
w[0, 2] = w0 - h
down = forward(p, X, y)["loss"].item()
w[0, 2] = w0
_, hand = manual(p, X, y)
_, ref = oracle(p, X, y)
print((up-down)/(2*h), hand["W2"][0,2].item(), ref["W2"][0,2].item())
```

After checking the signal three ways, we can [update the weights](/articles/manual-backpropagation/train/) and follow the accumulated effect across steps.
