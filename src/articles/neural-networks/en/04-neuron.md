# Build your first neuron

Connect weights and bias to the decision boundary and measure how saturation changes a neuron’s sensitivity.

<h2 id="worked-example">When should a balcony awning open?</h2>

Bright sun might make you want shade, but strong wind can change the decision. Give a neuron two signals, each either zero or one. Bright sun adds two points and strong wind subtracts three. Start from minus one so that the awning stays folded when neither signal arrives.

@photo A brass balance with weights on one arm, an adjustable counterweight and a lamp near its pivot. | The weights suggest the strength and direction of each signal. The adjustable counterweight suggests the bias that shifts the starting point.

The score before the decision is \(s=2x_{\rm sun}-3x_{\rm wind}-1\). Choose to open the awning when the score is positive. Sunshine on a calm day gives one. Add strong wind on that same sunny day and the score falls to minus two. These are hand-picked teaching weights. Learning starts when examples are allowed to adjust them.

@example-motion

```python
def awning(sun, wind):
    score = 2*sun - 3*wind - 1
    return score, score > 0

for sun, wind in [(0, 0), (1, 0), (1, 1)]:
    print(sun, wind, awning(sun, wind))
```

Compare increasing the sunlight weight with increasing the bias. The former changes sunny cases only. The latter shifts every score. Next you will use a smooth activation so you can measure the derivative of its output.

## Give two signals a weight each

In section 3, one path through the graph multiplied an input by a number. Do that twice. Imagine two sensors producing readings \(x_1\) and \(x_2\). Multiply each by a **weight** that sets the strength and direction of its effect. Add a **bias** \(b\) to set the starting response when both inputs are zero. Call the sum \(n\).

\[
n=x_1w_1+x_2w_2+b
\]

Subscript 1 pairs the first reading with its weight, and subscript 2 pairs the second reading with its weight. Take \(x_1=2\), \(w_1=-3\), \(x_2=0\), and \(w_2=1\). The first sensor contributes \(-6\) and the second contributes zero. Choosing \(b\approx6.88137\) gives \(n\approx0.88137\).

## Turn the sum into an output

If each layer only multiplies inputs by weights and adds biases, then many such layers can still be collapsed into a single affine transformation. A curved **activation function** lets the neuron represent a nonlinear response. We'll use \(\tanh\), which maps real numbers into the interval between \(-1\) and \(1\). Let \(o\) stand for the neuron's output.

\[
o=\tanh(n),\qquad \tanh(0.88137)\approx0.7071
\]

```python
import math

def neuron(x1, x2, w1, w2, bias):
    n = x1 * w1 + x2 * w2 + bias
    return math.tanh(n)

out = neuron(2, 0, -3, 1, 6.881373587)
print(round(out, 4))  # 0.7071
```

The statement `import math` makes Python's built-in mathematics module available under the name `math`. The expression `math.tanh(n)` calls its `tanh` function with the sum as input. The code calls the bias `bias`, while the equation uses \(b\).

## Apply the chain rule to a weight

The path from a weight to the output has two links. The first tells us how sensitive the sum is to the weight. That slope equals the corresponding input. The second tells us how sensitive the activation is to the sum. Because \(o=\tanh(n)\), we can compute the activation slope from the output we already have.

\[
\frac{do}{dn}=1-o^2\approx 1-0.7071^2\approx 0.5
\]

\[
\frac{\partial o}{\partial w_1}=(1-o^2)x_1\approx 1,\qquad
\frac{\partial o}{\partial w_2}=(1-o^2)x_2=0
\]

The second weight receives zero gradient on this example because its input is zero. Predict what happens when the second input moves away from zero, then watch its weight gradient in the lab.

@lab Inside a neuron

## Is the weight silent, or is the neuron saturated?

Set \(x_2=0\) and sweep \(w_2\) from end to end. Its input carries zero, so changing this weight has no effect. Set \(x_2=1\) and try again. The second sensor can now affect the response whenever the activation has an appreciable slope.

Now restore \(x_2=0\), set \(w_1=0\) and move the bias to 6. The activation exceeds \(0.9999\) while its slope drops to roughly \(0.000025\). Here the activation weakens the returning signal for **every** weight. Inspect the input and the activation slope separately to locate the reason a weight learns slowly.

## Find out when the returning signal weakens

When the output is close to \(1\) or \(-1\), its square is close to 1 and \(1-o^2\) is small. This is **saturation**. Increase the bias and watch the curve flatten. To check the initial slopes numerically, reuse the output of the Python example above.

```python
from math import tanh

out = tanh(2 * (-3) + 0 * 1 + 6.881373587)

local_slope = 1 - out**2
print(round(local_slope * 2, 4))  # 1.0
print(round(local_slope * 0, 4))  # 0.0
```

When we differentiate with respect to the input itself, the two factors in the multiplication swap roles. We get \(\frac{\partial o}{\partial x_1}=(1-o^2)w_1\approx-1.5\). For the bias, the activation slope passes through unchanged because the bias enters through addition.

## Draw the decision boundary before drawing the activation

Imagine sorting parts on a conveyor using two standardized measurements. Assign the positive class whenever the neuron output is positive. Choose \(w_1=1,w_2=-1\). Because the sign of \(\tanh(n)\) follows the sign of \(n\), we can draw the boundary directly in the input plane.

\[
n=x_1-x_2+b,\qquad n=0\ \Longleftrightarrow\ x_2=x_1+b
\]

At zero bias the line passes through points whose readings match. Increase the bias to 1 and the line moves up one unit along the \(x_2\) axis. Follow the part at \((1,1.5)\). Its sum starts at \(-0.5\) and ends at \(+0.5\), so its class changes even though neither measurement moved. Flipping one weight instead changes the orientation of the line. [Dive into Deep Learning on affine layers and activations](https://d2l.ai/chapter_multilayer-perceptrons/mlp.html)

@motion

## What does a response close to one tell you?

Multiply both weights and the bias by a positive constant \(k\). The zero boundary stays fixed while the transition between the regions sharpens. At an initial sum of \(0.5\), the output rises from about \(0.462\) for \(k=1\) to about \(0.9993\) for \(k=8\). We have observed no additional parts and checked no labels. This is an activation response. Treating it as a calibrated probability would require a probabilistic model and evaluation.

```python
from math import tanh

base_sum = 0.5
for scale in (1, 2, 4, 8):
    output = tanh(scale * base_sum)
    local = 1 - output**2
    print(scale, round(output, 5), round(local, 5), round(scale * local, 5))
```

Track the variable in the denominator of a derivative. The activation slope with respect to the **scaled sum** is \(1-o^2\). Sensitivity to the **original sum** is \(k(1-o^2)\). The example prints both. Try a point exactly on the boundary. A larger \(k\) increases sensitivity there even as it may suppress sensitivity farther away. Glorot and Bengio examine how initialization and activation distributions influence signals and gradients across many layers. [Original study on training deep feedforward networks](https://proceedings.mlr.press/v9/glorot10a.html)

## Why keep a bias when inputs are centred?

Centring sets the mean of each training feature. The useful decision threshold can still lie away from the origin. If a target changes when the difference between two centred measurements exceeds half a unit, a bias can place the threshold there.

<details>
<summary>Check your understanding</summary>

When \(x_2=0\), why does its weight have zero gradient on this example?

**The weight multiplies a zero input**. A change to the weight is multiplied by zero before reaching the sum. A different example can give that weight a gradient.

</details>

So far you've written a line for each derivative. In [section 5](../autograd/), the node will store the slope of each connection so that the program can run the backward pass itself.
