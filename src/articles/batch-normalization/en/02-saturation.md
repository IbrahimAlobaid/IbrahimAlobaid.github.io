# Where does a gradient fade?

Follow one signal through a tanh neuron in both directions.

<h2 id="worked-example">Why can the input move while the output barely changes?</h2>

Trace a pen along a curve that rises steeply in the middle and levels out at the ends. The same horizontal nudge produces a visible rise near the middle and almost none at the edge. That local sensitivity is what a gradient inherits when it passes backward through tanh.

@photo A mechanical probe touches a curved brass cam with a flat end. | The slope at the contact point predicts how far the output moves after a small input nudge.

Start at zero, then move to one and three. A large activation can look like a strong forward signal while giving the preceding layer little leverage to correct it. The first bar is the activation. The second is its slope.

@motion

## Separate preactivation from activation

Use an example with a single input equal to 1. The neuron multiplies it by a weight and adds a bias, here zero. Call that sum z, then pass it through tanh to obtain h. With weight 1 the activation is about 0.762. With weight 3 the sum rises to 3, yet the activation is already near its ceiling at 0.995. What does that mean for a weight that needs correction?

\[
z=wx+b,\qquad h=\tanh(z),\qquad \frac{dh}{dz}=1-h^2
\]

## Follow an error signal backward

Suppose the next layer sends back a gradient of 2 with respect to h. The chain rule multiplies that signal by the local slope. At z equal to 1 the sum receives about 0.840. At z equal to 3 it receives only about 0.020. Reverse the incoming gradient in the lab and observe which values move. Changing the weight moves the operating point on the curve; changing the incoming gradient affects only the backward pass.

\[
\frac{\partial L}{\partial z}=\frac{\partial L}{\partial h}(1-h^2),\qquad
\frac{\partial L}{\partial w}=x\frac{\partial L}{\partial z}
\]

@lab Activation and slope

## Trace one gradient through six layers

Isolate the activation in a teaching chain. Give each connection weight one and choose biases so that each of six units has the same local slope. Backpropagation multiplies those slopes. How much of a unit signal survives?

```python
from math import tanh

for z in (0, 1, 3):
    local_slope = 1 - tanh(z)**2
    print(z, f"{local_slope:.5f}", f"{local_slope**6:.3g}")
```

At z=1 about five thousandths survive. At z=3 much less gets through. Real layers have different operating points and weights, so read the actual gradients alongside this estimate.

## Check the slope without a deep learning library

Move the input a small distance in each direction and measure the slope between the endpoints. A centered difference cancels part of the approximation error for a smooth curve. It is a practical check on a local derivative or an unexpected minus sign.

```python
from math import tanh, isclose

for x in (1.0, 3.0):
    step = 1e-4
    numerical = (tanh(x + step) - tanh(x - step)) / (2 * step)
    analytic = 1 - tanh(x)**2
    assert isclose(numerical, analytic, rel_tol=1e-6)
    print(x, round(numerical, 6))
```

With double-precision arithmetic a step of 0.0001 gives good agreement at both points. At extremely small steps, subtracting two nearly equal values can introduce error. Try a range of steps before judging your derivative.

Glorot and Bengio studied how activations and gradients propagate at initialization. [AISTATS paper](https://proceedings.mlr.press/v9/glorot10a.html)

**Check your understanding** · Does one saturated activation in one example justify dropping the unit?

<details><summary>Read the reasoning</summary>

Inspect it across examples and over time. It may be highly responsive on other examples despite the flat slope for this one.

</details>

## Check the derivative with autograd

```python
import torch

z = torch.tensor([1., 3.], requires_grad=True)
h = z.tanh()
loss = (2 * h).sum()
loss.backward()
print(h.detach().tolist())
print(z.grad.tolist())  # about [0.840, 0.020]
```

Summing gives us one scalar to differentiate, so each output receives an incoming gradient of 2. On a real batch that incoming gradient varies by example. We will flag an activation as saturated when its absolute value exceeds 0.97, a diagnostic threshold we choose. One saturated example says little about the neuron as a whole; inspect its column across examples and time. In [article 3](/articles/batch-normalization/fan-in/) we will ask why many values might reach the ends of the curve together.
