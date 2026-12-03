# One function, two ways to compute it

Differentiate an activation two ways, check both numerically, then test the limits of gradient checking at a ReLU corner.

<h2 id="worked-example">Is one matching reading enough?</h2>

On the bench a sealed box sits beside one with its gears exposed. Send the same number into both. If their needles line up, they agree on that trial. To trust that they implement the same function, we also need to know what happens around that reading.

@photo A shared knob connects to an opaque module and an exposed gear train, with a gauge for each. | Different mechanisms can give the same reading at one setting. Nudge the knob and watch how each reading changes.

The first path computes \((x+1)^2-1\), the second \(x^2+2x\). Expanding the brackets confirms equivalence. At two, both give eight with slope six. Introduce a small bug: write a fixed four in place of \(2x\). The test at two still passes, but the altered function rises with a slope of only four. Watch what happens when you move from two to 2.01.

@example-motion

```python
def folded(x):
    return (x + 1)**2 - 1

def expanded(x):
    return x*x + 2*x

def faulty(x):
    return x*x + 4

for fn in (folded, expanded, faulty):
    x, h = 2, 0.001
    slope = (fn(x + h) - fn(x - h)) / (2*h)
    print(fn(x), round(slope, 4))
```

If the derivative test fails, record each intermediate value. You can then find the point where a dependence on the input became a constant. The same approach is useful when checking the activation later in this chapter.

## Build an activation from familiar operations

Section 4 treated \(\tanh(n)\) as one operation. In section 5 we learned to differentiate an entire graph. Now we can ask what happens if we express the activation using an exponential, a subtraction, an addition, and a division. Will both the output and its derivative match?

\[
E=\exp(2n),\qquad o=\frac{E-1}{E+1}=\tanh(n)
\]

The notation \(\exp(t)\) means \(e^t\), where \(e\) is the base of the natural logarithm. At \(n=0\), we get \(E=1\) and the output is zero. At \(n\approx0.88137\), we expect the familiar neuron output of about \(0.7071\).

## Differentiate the fraction in two steps

To extend our engine, we need the derivative of an exponential and the power rule for a constant exponent \(k\). The second rule lets us turn division by a nonzero number into multiplication by its reciprocal. Here the denominator \(E+1\) is always positive.

\[
\frac{d}{dt}\exp(t)=\exp(t),\qquad
\frac{d}{dt}t^k=kt^{k-1}
\]

First differentiate the quotient with respect to \(E\). Then multiply by the derivative of \(E\) with respect to \(n\). The factor of 2 in that last derivative comes from the input \(2n\) to the exponential.

\[
\frac{do}{dE}=\frac{(E+1)-(E-1)}{(E+1)^2}=\frac{2}{(E+1)^2}
\]

\[
\frac{do}{dn}=\frac{2}{(E+1)^2}\cdot 2E\allowbreak
=\frac{4E}{(E+1)^2}=1-o^2
\]

For the final equality, substitute the fraction for \(o\) and put both terms over a common denominator. At \(n=0\), the slope is 1. As \(n\) grows, the output approaches 1 and the slope shrinks. You saw the same behavior when the neuron saturated.

## Implement both paths and compare them

Use the `neural_lab.py` file from the previous section. Create two inputs at the same value so each graph accumulates its own gradient. For an expression like `2 * b`, Python can call `__rmul__` on the `Value` object on the right. Division in the lab file uses the power `** -1` to compute the reciprocal.

```python
from neural_lab import Value

a = Value(0.881373587)
direct = a.tanh()
direct.backward()

b = Value(0.881373587)
E = (2 * b).exp()
expanded = (E - 1) / (E + 1)
expanded.backward()

print(round(direct.data, 4), round(expanded.data, 4))  # 0.7071 0.7071
print(round(a.grad, 4), round(b.grad, 4))              # 0.5 0.5
```

## Check the slope from outside the graph

In section 1 you took a second sample to the right of the first. This time, take one sample on each side of the point. They are \(2h\) apart. The slope of the line between them is the **central difference**. We use an approximation sign because \(h\) is small and finite. For a smooth function, symmetry cancels the first-order approximation error.

\[
f'(n)\approx\frac{f(n+h)-f(n-h)}{2h}
\]

```python
import math

n = 0.881373587
h = 0.00001
central = (math.tanh(n + h) - math.tanh(n - h)) / (2 * h)
print(round(central, 4))  # 0.5
```

@lab Three ways to check a slope

## When can two matching numbers mislead you?

At zero, the derivative of \(\tanh\) is 1. An implementation that always returns 1 would pass there. Check zero, then \(0.88\), then 3 and record the slopes. Sampling different parts of the curve tells you more than printing another decimal place at one point.

The expanded exponential is convenient for inspecting a small graph. At a large positive input \(e^{2n}\) can overflow even though the activation stays bounded. Use `math.tanh` for numerical work. When checking a derivative near zero, examine the absolute discrepancy too. Dividing by a tiny slope magnifies relative error.

Move \(n\) away from zero. Compare the slope from the single node, the slope from the expanded graph, and the central difference. The last decimal place can differ because of numerical precision. A larger discrepancy is a reason to inspect the connections, especially the two that use \(E\).

## Check the neuron in PyTorch

A **tensor** is a numerical structure that can hold a scalar or a multidimensional array. If `torch` is installed in your Python environment, run the example below. The named arguments configure the tensor. The setting `requires_grad=True` requests gradient tracking, and `dtype=torch.float64` uses precision close to our earlier Python calculations. The method `item()` extracts the number from a one-element tensor.

```python
import torch

n = torch.tensor(0.881373587, dtype=torch.float64, requires_grad=True)
o = n.tanh()
o.backward()
print(round(o.item(), 4), round(n.grad.item(), 4))  # 0.7071 0.5
```

<details><summary>Check the complete neuron in PyTorch</summary>

The method `unbind()` unpacks the tensor into five values. After backpropagation, `values.grad` holds the gradients in the original order of the inputs, weights, and bias. An activation kernel applies the same local backward rule to each element. A custom `torch.autograd.Function` specifies a forward computation and the backward rule for each input.

```python
import torch

values = torch.tensor([2, 0, -3, 1, 6.881373587],
                      dtype=torch.float64, requires_grad=True)
x1, x2, w1, w2, bias = values.unbind()
out = (x1*w1 + x2*w2 + bias).tanh()
out.backward()
print([round(v, 4) for v in values.grad.tolist()])
# [-1.5, 0.5, 1.0, 0.0, 0.5]
```

</details>

<details><summary>Optional extension into activation and classification</summary>

The function \(\operatorname{ReLU}(x)=\max(0,x)\) has slope 1 for positive inputs and 0 for negative ones. At its corner we choose zero in the lab implementation. A classifier can convert class scores \(s_i\) to probabilities \(p_i\) using **softmax**. If the fourth class is correct, we use its negative log probability as the loss.

\[
p_i=\frac{\exp(s_i)}{\sum_{j=1}^{4}\exp(s_j)},\qquad
L=-\log(p_4)
\]

At the scores \((0,3,-2,1)\), the loss gradient is approximately \((0.0418,0.8390,0.0057,-0.8865)\) in that order. Subtracting the gradient raises the correct class's score. To check the result with a gradient-tracking tensor `scores`, compute `-torch.log_softmax(scores, dim=0)[3]` and call `backward()` on the loss. Python gives the fourth class index 3.

</details>

## Design a test capable of catching a broken derivative

Two implementations can agree because both call the same faulty backward rule. Have the numerical check call the **forward function** alone. Try an input near zero, one in a curved region, and one near saturation. Specify an absolute tolerance to handle values near zero and a relative tolerance for larger derivatives.

\[
|g_{\mathrm{num}}-g_{\mathrm{rule}}|\leq a+r\,|g_{\mathrm{rule}}|
\]

Start in double precision. If the check fails, sweep \(h\) in both directions and record how the discrepancy changes. Improvement as a large step shrinks is consistent with approximation error. Deterioration at tiny steps can come from subtracting values that floating point barely distinguishes. PyTorch documents precision expectations for `gradcheck` and the complications at nondifferentiable points. [Official gradcheck documentation](https://docs.pytorch.org/docs/stable/generated/torch.autograd.gradcheck.gradcheck.html)

## Moving the sample can change the verdict

Consider `ReLU`, the function \(r(x)=\max(0,x)\). Adopt the engine convention \(r'(0)=0\). Centre the numerical test at zero and its symmetric slope is always one half: one endpoint is on the rising segment and the other on the flat segment. Even at a positive point such as \(x=0.05\), a step that crosses zero measures two different regimes.

@motion

```python
def relu(x):
    return max(0.0, x)

for x in (0.05, 0.0):
    for h in (0.2, 0.1, 0.05, 0.01):
        numeric = (relu(x+h) - relu(x-h)) / (2*h)
        print(x, h, round(numeric, 4))
```

At \(0.05\) the derivative is one. A step of \(0.2\) measures \(0.625\), while a step of \(0.01\) measures one. Move the centre to zero and repeat. The result stays at one half however small the step becomes. Check the smooth regions numerically and test the implementation’s chosen corner convention directly. They answer different questions. [Stanford guidance on kinks and centred differences](https://cs231n.github.io/neural-networks-3/)

## What should I change first when a check fails?

Choose a deterministic point away from a kink. Check one parameter and log both perturbed forward values alongside the analytic slope. If the floating-point forward values are identical for a tiny step, increase the step before changing the derivative rule.

<details>
<summary>Check your understanding</summary>

When tanh is expanded into an exponential and a fraction, what do you expect at the same input?

**Matching outputs and derivatives within numerical precision**. Both expressions compute the same function. Finite precision can introduce small differences.

</details>

We now have a neuron whose backward rule we've checked three ways. In [section 7](../layers/), we'll build a layer of neurons and pass its output into the next layer.
