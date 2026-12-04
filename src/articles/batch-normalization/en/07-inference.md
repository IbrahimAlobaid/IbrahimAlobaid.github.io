# How do we predict one example?

Accumulate training statistics, freeze them and test what happens when the batch peers change.

<h2 id="worked-example">Which ruler goes with you into inference?</h2>

Training is over and one person enters a single name. If you need other people's names to estimate feature statistics, the answer may change whenever another request arrives. A standard BatchNorm layer carries a per-feature record of means and variances into evaluation.

@photo A gauge with a lockable reference beside a calibration notebook. | Evaluation reads the saved reference instead of recalibrating it for every request.

The animation shows three successive batch means. Start the buffer at zero and give each new batch half the weight. The stored means become 2, 5 and 4.5. Notice the distinction between the last batch you saw and the value you saved.

@motion

## Keep a record of training batches

Suppose you want a single next-character prediction after training. Its answer should be independent of whether another user submits a name at the same instant. In its usual configuration BatchNorm stores a running mean and variance for each feature. During training, the current batch supplies the statistics for its own outputs and updates the record for later use. Gamma and beta learn through gradients; the stored statistics follow a separate arithmetic update.

\[
r_{\rm new}=(1-m)r_{\rm old}+m\,r_{\rm batch}
\]

In PyTorch’s convention, m is the weight on the newest batch. Raising it responds faster to recent batches and also follows their noise more closely. For `BatchNorm1d` the training forward uses variance with denominator B, while the running variance update uses the estimate with denominator B−1. The distinction is visible in a tiny batch. For the two-dimensional input used here, PyTorch training requires more than one example.

## Calculate the first update by hand

Start with running mean zero and running variance one. Take the batch 4, 2 and 6. Its mean is 4, the variance for the training forward is 8/3 and the estimate entering the variance buffer is 4. At m equal to 0.5 the new running mean is 2 and variance is 2.5. In evaluation, input 4 now standardizes to about 1.265. In training on this batch it sits at the mean and standardizes to zero.

@lab Training and evaluation modes

Record a batch, switch to evaluation and change the peers. The output for the fixed example stays the same. Return to training and change them again. Only the record button changes memory in this simulator, letting you inspect the state before and after each update.

## How much of an old batch remains?

Suppose the underlying mean jumps from zero to ten and stays there. How many batches does the buffer take to catch up? Iterate the exponential moving average and calculate the remaining gap. Each step multiplies that gap by one minus the momentum in PyTorch's convention.

```python
for momentum in (0.1, 0.5):
    running = 0.0
    for _ in range(10):
        running = (1 - momentum) * running + momentum * 10
    gap_fraction = (10 - running) / 10
    assert abs(gap_fraction - (1 - momentum)**10) < 1e-12
    print(momentum, round(running, 3), round(gap_fraction, 4))
```

After ten batches, momentum 0.1 leaves roughly 35% of the initial gap. Momentum 0.5 leaves just under one thousandth. A high momentum adapts rapidly while also giving the most recent batch's noise more weight.

## Test that one request is independent of its neighbors

Check inference behavior directly. Run one example with two neighbors, repeat with very different neighbors, then run it alone. First populate a layer's buffers from a reference batch and call eval. This catches a mode error that testing a single prediction can miss.

```python
import torch
from torch import nn

bn = nn.BatchNorm1d(1)
with torch.no_grad():
    bn(torch.tensor([[1.], [3.], [8.]]))
    bn.eval()
    def score(values):
        return bn(torch.tensor(values).view(-1, 1))[0]
    solo = score([4.])
    assert torch.allclose(solo, score([4., 2., 6.]))
    assert torch.allclose(solo, score([4., -100., 200.]))
    print(round(solo.item(), 4))
```

The results agree to numerical precision. This assumes running statistics are enabled. With track_running_stats=False the layer uses batch statistics during evaluation too. For a two-dimensional (B,F) input a singleton is then insufficient for this operation in PyTorch.

PyTorch specifies the running-variance estimator and when the layer uses batch statistics. [BatchNorm1d reference](https://docs.pytorch.org/docs/stable/generated/torch.nn.BatchNorm1d.html)

**Check your understanding** · Is freezing gamma and beta enough to stop the buffers from changing?

<details><summary>Read the reasoning</summary>

Freezing parameters affects the optimizer. Training-mode forward passes still update the buffers. To evaluate with the stored statistics, set the layer mode with eval.

</details>

## Separate layer mode from gradient tracking

```python
import torch
from torch import nn

bn = nn.BatchNorm1d(1, momentum=0.5)
x = torch.tensor([[4.], [2.], [6.]])
bn.train()
with torch.no_grad():
    print(bn(x)[0].item())
print(bn.running_mean.item(), bn.running_var.item())  # 2, 2.5
bn.eval()
with torch.no_grad():
    print(bn(torch.tensor([[4.]])).item())  # about 1.265
```

The `no_grad()` context disables gradient recording, but a layer in training mode still updates its statistics. Calling `eval()` switches the layer to its frozen record, even for one row. To recalibrate, use representative training data with fixed weights and keep validation and test examples out of those updates. In [the final article](/articles/batch-normalization/fold/) we use this fixed record to simplify inference. [BatchNorm1d documentation](https://docs.pytorch.org/docs/stable/generated/torch.nn.BatchNorm1d.html)
