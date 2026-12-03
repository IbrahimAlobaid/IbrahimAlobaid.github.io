# From neuron to network

Work out shapes and parameter counts, then see how two hidden units can represent XOR.

<h2 id="worked-example">Two units measure a deviation from opposite sides</h2>

A workshop wants pieces five centimetres long. A three-centimetre piece and a seven-centimetre piece miss the target by the same amount. A signed difference alone gives minus two for the first and plus two for the second. How can two simple signals measure the size of the error?

@photo A beam crosses several separated stencil plates on an optical bench before reaching a screen. | Each stage shapes what reaches the next. In the numerical example two units separate excess from shortfall before the output adds their signals.

Send the same length to two units. The first returns \(\max(0,x-5)\), keeping only excess. The second returns \(\max(0,5-x)\), keeping only shortfall. The operation that keeps a positive input and returns zero below it is called ReLU. Adding the outputs gives \(|x-5|\). Predict which unit will light up before you advance each frame.

@example-motion

```python
def deviation(length):
    excess = max(0, length - 5)
    shortfall = max(0, 5 - length)
    return excess, shortfall, excess + shortfall

for length in (3, 5, 7):
    print(length, deviation(length))
```

At length five both units are silent. If you added the two signed differences before removing their negative parts, they would cancel at every length. The ordering of the operations is what makes the little network useful.

## Give several neurons the same input

The neuron you tested computes one output. Give four neurons the same example, each with its own weights and bias, and you get four numbers. These form the output of a **layer**. To write the calculation compactly, use \(j\) for the neuron, \(i\) for the input, and \(m\) for the number of inputs.

\[
z_j=b_j+\sum_{i=1}^{m} w_{ji}x_i,\qquad h_j=\tanh(z_j)
\]

The large \(\sum\) tells us to multiply for each input and then add the products. The weight \(w_{ji}\) belongs to the connection from input \(i\) to neuron \(j\). With two inputs, the formula reduces to the one from section 4. Try a bias of zero, inputs \((2,1)\), and weights \((-1,3)\). Then \(z=-2+3=1\) and the output is about \(0.7616\).

```python
import math

inputs = [2, 1]
weights = [-1, 3]
total = 0
for x, w in zip(inputs, weights):
    total += w * x
print(total, round(math.tanh(total), 4))  # 1 0.7616
```

The function `zip` pairs elements by position. On the first iteration, `x=2` and `w=-1`. On the second they are 1 and 3. The indented line inside `for` adds each pair's contribution to the total. In the lab file, `sum` collects the same contributions in a shorter expression.

## Pass one layer's outputs to the next

We'll build a feedforward **multilayer perceptron**, abbreviated `MLP`. The widths are \((3,4,4,1)\). The first hidden layer receives three measurements and returns four numbers. The second receives those four numbers. One output neuron then turns its four inputs into a single prediction. A hat over the letter denotes a predicted value, \(\hat y\).

We call the two inner layers *hidden* because training supplies a target for the final output of each example. The error signal reaches the inner neurons through the connections whose gradients you traced in section 5.

## Count the parameters before adjusting a layer

A neuron with \(m\) inputs needs \(m\) weights and one bias. If a layer has \(n\) neurons, multiply the parameters per neuron by \(n\) to obtain the layer's parameter count \(P\).

\[
P=n(m+1)
\]

\[
P_1=4(3+1)=16,\qquad P_2=4(4+1)=20,\qquad P_3=1(4+1)=5
\]

The whole network has \(16+20+5=41\) parameters. Before using the diagram, predict what happens if the first hidden layer grows to five neurons. The new neuron needs four parameters of its own, and the second layer needs four new weights to receive its output. The total becomes 49.

@lab Design a layer

## What does one extra neuron buy?

An extra neuron in the first hidden layer gets three incoming weights and a bias. It also creates a new connection to each of the four neurons in the next layer. Widen the first layer from four to five and the total grows by eight. Now set the second width to two and repeat. How much does the extra neuron cost?

Stack the weights of each neuron as a row of a matrix and the entire layer fits on one line. With inputs represented by a column vector, the column count of the weight matrix must match the input length. Apply the activation elementwise to get one response per row.

\[
W\in\mathbb{R}^{m\times n},\quad x\in\mathbb{R}^{n},\quad h=\tanh(Wx+b)\in\mathbb{R}^{m}
\]

## Trace the layers in Python

Import `MLP` from the same lab file you used for `Value`. The call `MLP([3, 4, 4, 1])` passes the list of widths to the network constructor. Once the network exists, its `__call__` method lets you write `net(example)` as a function call.

```python
from neural_lab import MLP

net = MLP([3, 4, 4, 1])
example = [2, 3, -1]
values = example
for layer in net.layers:
    values = layer(values)
    print(len(values))  # 4, then 4, then 1

print(len(net.parameters()))  # 41
print(values[0].data == net(example).data)  # True
```

The function `len` returns the number of elements in a list. Seeing 4, then 4, then 1 tells you that the values reached the right destination. The operator `==` tests equality. It returns `True` when passing through the layers by hand produces the same value as calling the network. The method `parameters()` collects references to the weights and biases that actually took part in the calculation. One loop can therefore update them all.

## Why would a network need a hidden layer?

Two switches control an alarm. It sounds exactly when the switches differ. Plot the four XOR inputs at the corners of a square. Opposite corners have target one and the remaining corners have target zero. A straight decision line cannot put the two positive corners strictly on one side and the two negative corners on the other. Giving boundary points a consistent tie rule does not solve the problem either.

Write two layers without an intervening activation. The expression \(W_2(W_1x+b_1)+b_2\) reduces to one matrix \(W_2W_1\) and one bias. Adding such layers does not change the geometry of the decision boundary. The interesting change comes when the hidden layer can construct a nonlinear feature. [Dive into Deep Learning on multilayer perceptrons](https://d2l.ai/chapter_multilayer-perceptrons/mlp.html)

## Build an XOR representation by hand

Make one hidden unit detect “first exceeds second” and the other detect the reverse. Pass each signed difference through `ReLU` and add the results. On binary inputs, the sum equals the absolute difference and implements the XOR truth table.

\[
h_1=\max(0,x_1-x_2),\quad h_2=\max(0,x_2-x_1),\quad \hat y=h_1+h_2
\]

@motion

```python
from itertools import product

def hidden(x1, x2):
    return max(0, x1 - x2), max(0, x2 - x1)

for x1, x2 in product((0, 1), repeat=2):
    h1, h2 = hidden(x1, x2)
    prediction = h1 + h2
    assert prediction == (x1 ^ x2)
    print((x1, x2), (h1, h2), prediction)
```

Look at \((0,0)\) and \((1,1)\). They were far apart in input space but now map to the same hidden point, exactly what their common target needs. The remaining cases can be separated by \(h_1+h_2>0.5\). We chose the weights by hand to expose the representation. Training asks a loss to guide weights toward useful representations, and different initializations may discover different solutions.

For a further experiment, initialize two hidden units with identical incoming weights, biases **and outgoing weights**. Under deterministic updates they receive identical signals and remain copies. Distinct random initial weights break this symmetry. Scaling initialization with layer widths also helps control signal magnitudes early in training. [Numerical stability and initialization](https://d2l.ai/chapter_multilayer-perceptrons/numerical-stability-and-init.html)

## Does a larger batch add parameters?

Every example uses the same weights and biases. Doubling the number of examples roughly doubles the activations to compute and store while keeping the lab network at 41 parameters. Changing a layer’s width changes its parameter count.

<details>
<summary>Check your understanding</summary>

A layer has three neurons, each with two inputs and a bias. How many parameters does it learn?

**9**. Each neuron has two weights and one bias. Three parameters times three neurons gives nine.

</details>

We have 41 parameters and one prediction for each example. In [section 8](../training/), we'll measure the difference between a prediction and its target, then use the derivatives to reduce that difference.
