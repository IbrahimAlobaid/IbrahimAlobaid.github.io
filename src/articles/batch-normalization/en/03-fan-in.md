# How large should a weight be?

Measure how input count changes the variance of a sum and choose an initialization scale.

<h2 id="worked-example">Why weaken each connection as fan-in grows?</h2>

Several strings pull on a single lever. Add more strings of the same strength and the combined pull can fluctuate more. In a neural layer we care about the fluctuations of the sum before activation. For independent centered contributions, we can predict the size of those fluctuations.

@photo Parallel threads feed one brass lever connected to a spring. | Each thread represents an input contribution. Weight scale controls their combined effect.

Increase fan-in from four to sixteen and then sixty-four. Unit-variance weights double the predicted standard deviation at each step. Divide their scale by the square root of fan-in and the predicted standard deviation stays near one.

@motion

## Why does width change the output scale?

Picture a neuron summing 16 products. Suppose each input and weight is independent, centered and has variance one. Each product has variance one. With independent terms, variances add to 16, so the sum has standard deviation 4. The number of contributions entering the neuron matters even when every individual weight looks ordinary.

\[
z=\sum_{i=1}^{n}w_i x_i,\qquad
\operatorname{Var}(z)=n\,\operatorname{Var}(w)\operatorname{Var}(x)
\]

## Choose the scale from the fan-in

To give the sum a standard deviation near 1 before activation, initialize weights with standard deviation one over the square root of n. A gain g can adjust this scale for the activation. A linear layer often starts at gain 1. For ReLU, square root of 2 follows from tracking the second moment of a symmetric input. A common tanh setting is 5/3; measure its effect across layers because tanh outputs stay between −1 and 1.

\[
\sigma_w=\frac{g}{\sqrt{n}}
\]

Start with 16 inputs and gain 1. Switch between raw weights and fan-in scaling. Compare the predicted standard deviation with the one measured before tanh on a finite sample. Vary the seed to see sampling variation, then hold it fixed and adjust the gain. The histogram shows activations after tanh.

@lab Prediction versus measurement

## Try a case that breaks independence

Repeated letters in a window can give correlated features. Isolate what correlation does by fixing equal positive weights. Compare independent inputs with a batch in which every input column copies the same value. Fixing the weights makes the effect of input correlation visible.

```python
import torch

g = torch.Generator().manual_seed(19)
n = 16
x = torch.randn(8000, n, generator=g)
w = torch.full((n,), n**-0.5)
for batch in (x, x[:, :1].expand_as(x)):
    print(round((batch @ w).std(correction=0).item(), 2))
```

Independent contributions partly cancel and the standard deviation stays near one. Perfectly correlated inputs move together and produce a standard deviation near four at width sixteen. Measuring activations on actual data complements the derivation under its assumptions.

## Identify which dimension is actually fan-in

Write down the number of input features and output units before choosing the scale. With twelve inputs and 48 outputs, unit-gain fan-in scaling calls for a standard deviation near 0.289. Reversing the dimensions gives 0.144, half the intended size.

```python
import torch
from torch import nn

w = torch.empty(12, 48)
g = torch.Generator().manual_seed(8)
nn.init.kaiming_normal_(w.T, mode="fan_in", nonlinearity="linear", generator=g)
print("expected", round(12**-0.5, 3))
print("sample", round(w.std(correction=0).item(), 3))
```

The shape (12, 48) follows the x @ W convention. Passing its transpose to the initializer makes PyTorch read twelve input features. Use the lab to see what happens after tanh. For ReLU, the square-root-of-two gain follows a second-moment argument after discarding negative values of a symmetric signal.

He and colleagues derived initialization for rectifiers. PyTorch documents the weight orientation assumed by its initializers. [Original paper](https://arxiv.org/abs/1502.01852) · [Initialization reference](https://docs.pytorch.org/docs/stable/nn.init.html)

**Check your understanding** · If width grows from sixteen to sixty-four at fixed gain, what happens to the required weight variance?

<details><summary>Read the reasoning</summary>

The standard deviation halves and the variance falls to a quarter. Distinguish them when calling a normal random-number generator.

</details>

## Apply the rule to a character network

```python
import math
import torch

g = torch.Generator().manual_seed(7)
x = torch.randn(512, 12, generator=g)
w = torch.randn(12, 32, generator=g) * (5/3) / math.sqrt(12)
z = x @ w
print(z.std(correction=0).item(), z.tanh().std(correction=0).item())
```

Our name model has three positions and four embedding coordinates per character, so the first layer has fan-in 12. In the example the weight matrix is input by output for `x @ w`. PyTorch’s `nn.Linear` stores output by input. Real character inputs can be correlated, which makes the variance calculation an approximation to [check in the actual network](/articles/batch-normalization/diagnose/). [PyTorch initialization documentation](https://docs.pytorch.org/docs/stable/nn.init.html)
