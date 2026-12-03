# Train your first network

Train the network on four examples and distinguish a correct gradient from better predictions on unseen data.

<h2 id="worked-example">When should you stop adjusting the scale?</h2>

Imagine learning a scale factor on one instrument and transferring it to another. On the training instrument, readings one and two should map to two and four. On a reserved second instrument they map to 1.5 and three. This deliberate discrepancy lets us see when the model begins to specialize in the first instrument.

@photo Two separate targets, with pins close to the centre of one and spread farther from the other, beside an adjustment dial. | Adjust on one board and measure on another. Pins approaching the training bullseye tell us only part of the story about a new instrument.

Use \(\hat y=wx\) and start at \(w=0\). Training uses mean squared error on the first instrument’s two readings only. A learning rate of 0.1 moves the weight to one, then 1.5, then 1.75. Before playing the animation, guess which weight best serves the second instrument. Gold shows training loss and green shows validation loss.

@example-motion

```python
def mse(weight, targets):
    return sum((weight*x - y)**2 for x, y in zip((1, 2), targets)) / 2

weight = 0.0
for step in range(4):
    print(step, weight, mse(weight, (2, 4)), mse(weight, (1.5, 3)))
    gradient = sum(x * (weight*x - y) for x, y in zip((1, 2), (2, 4)))
    weight -= 0.1 * gradient
```

Among these steps, 1.5 is the best validation weight. Training loss keeps falling after that while validation loss rises. A real evaluation needs many more readings and instruments. The tiny example isolates the reason for separating updates from the choice of stopping point.

## Give each prediction a target

In section 7 you saw how the network turns three measurements into a single number. Now we need a way to decide whether a prediction has improved. We have four examples, each with a target of \(1\) or \(-1\). Write \(y_i\) for the target of example \(i\) and \(\hat y_i\) for its prediction.

Combine the errors into a single **loss**. For each example, subtract its target from its prediction, square the difference, then add the four squared errors. Squaring keeps positive and negative errors from cancelling, and gives larger errors more influence.

\[
L=\sum_{i=1}^{4}(\hat y_i-y_i)^2
\]

For a prediction of \(0.8\) and a target of \(1\), the contribution is \((0.8-1)^2=0.04\). If the target were \(-1\), it would be \((0.8+1)^2=3.24\). This loss is the **sum**. Dividing by 4 would give the mean and would also divide its gradients by 4.

## Translate the summation sign into a loop

Create a new file next to `neural_lab.py` and run the snippets in this section in order. The imported `samples` contain the input rows, and `targets` contains their targets in matching order. The first print statement displays one row alongside its target.

```python
from neural_lab import MLP, samples, targets

net = MLP([3, 4, 4, 1])
print(samples[0], targets[0])  # [2, 3, -1] 1

def batch_loss(model):
    loss = 0
    for x, y in zip(samples, targets):
        prediction = model(x)
        loss += (prediction - y)**2
    return loss

before = batch_loss(net).data
```

Each iteration through `zip` takes one row and its target. The prediction `model(x)` is a `Value` node, so the graph stays connected through subtraction, squaring, and addition. The function returns the loss node from which we can differentiate. We read `.data` when saving `before` because we want a number to compare with the later loss.

## Turn the loss derivative into a step

In section 3 we added the gradient to increase an output. Here our goal is to **decrease** the loss. Move from the current parameter \(p_t\) to the new value \(p_{t+1}\) in the direction opposite its loss gradient. The **learning rate** \(\eta\) controls how far the parameter moves per unit of gradient.

\[
p_{t+1}=p_t-\eta\,\frac{\partial L}{\partial p_t}
\]

Suppose a weight is \(0.8\), its gradient is \(-2\), and the learning rate is \(0.05\). The weight increases, since increasing this weight locally lowers the loss.

\[
p_{t+1}=0.8-0.05(-2)=0.9
\]

Take one step in the lab and inspect the table. Which example's squared error fell the most? Each new point on the curve shows the loss **after predicting again with the updated weights**.

@lab Train on four examples

## What has the network actually learned?

Set a baseline before the first update. A predictor that always outputs zero incurs a squared error of one on each of the four targets, for a total loss of 4. After training, inspect the table. Aggregate loss can fall while one prediction gets worse. Pick the row with the largest squared error and follow its share of the loss over ten steps.

Fitting four examples with 41 parameters answers a narrow question. To test generalization, first specify how to obtain examples with known targets. Set aside a group that participates in neither weight updates nor learning-rate selection. Compare **mean** squared errors so the scores remain comparable when group sizes differ. Checking a derivative and testing whether a model is useful are separate experiments.

## Put the training loop together in Python

```python
from neural_lab import MLP, batch_loss

net = MLP([3, 4, 4, 1])
before = batch_loss(net).data

for step in range(80):
    loss = batch_loss(net)
    net.zero_grad()
    loss.backward()
    for p in net.parameters():
        p.data -= 0.05 * p.grad

after = batch_loss(net).data
print(after < before)       # True
print(round(after, 4))      # 0.011
```

The expression `range(80)` produces the integers from 0 through 79, so the outer loop runs eighty times. Each time we build a fresh forward graph, clear the parameter gradients, and run backward from the loss. The inner loop visits all 41 parameters. The operator `-=` subtracts the step and stores the new value. Both loops end when the `after` line returns to the left margin. The printed result uses the fixed initialization in the Python file. The browser lab has its own repeatable initialization.

Why clear gradients when we learned to accumulate them? Within **one graph**, we need the contribution from every path and every example. After a weight update, we're measuring the slope at **a new point**. Turning off gradient clearing in the lab adds the old point's gradient to the new one. Reset to the same starting weights and compare both settings at the same learning rate. An overly large step can make the loss oscillate or push neurons into saturation.

## Return to the question from section 1

At the beginning you nudged one number and measured its effect. Now you can nudge **one weight in the trained network** and check the derivative of the entire loss. Save the original weight, evaluate the loss on either side, then restore the weight before the backward pass. This is the central difference from section 6.

```python
from neural_lab import MLP, batch_loss, train

net = MLP([3, 4, 4, 1])
train(net, steps=80, rate=0.05)

p = net.parameters()[0]
original = p.data
h = 0.00001

p.data = original + h
up = batch_loss(net).data
p.data = original - h
down = batch_loss(net).data
p.data = original

net.zero_grad()
batch_loss(net).backward()
numeric = (up - down) / (2 * h)
print(abs(numeric - p.grad) < 0.000001)  # True
```

The function `abs` measures the size of the discrepancy. A result of `True` means the two slopes agree for this weight within the chosen tolerance. You can now interpret the loss curve and independently check the calculation that moved it.

<details><summary>How does this loop extend to larger networks?</summary>

We can train on a small batch drawn from a larger dataset, reduce the learning rate gradually, and choose a loss suited to the task. For example, a classifier with an unrestricted score \(s\) and a target \(y\) of plus or minus one can use the margin loss \(\max(0,1-ys)\). A penalty that grows with squared weights can also be added. For a language model, the loss can measure the probability assigned to the correct next token, much like the classification example in section 6.

The cycle of prediction, loss measurement, differentiation, and update remains visible in each case. In this lab you've measured learning on the four training examples. To assess generalization, measure error on new examples whose targets are known.

</details>



## A controlled experiment with two loss curves

A falling curve in the lab tells you that the engine fits the four training examples more closely. To separate fitting from evaluation, temporarily reduce the network to one weight with no bias, \(\hat y=wx\). Imagine a miscalibrated sensor that recorded training targets as \(2x\). A calibrated validation sensor records the correct targets \(x\). We deliberately introduce this measurement shift so that its cause is known.

Train at \(x=-1,0,1\) and validate at \(x=-0.5,0.5\). Mean squared error on the two sets gives a pair of curves you can predict on paper. Use a learning rate of \(3/8\) and a starting weight of zero.

\[
L_{\rm train}=\tfrac{2}{3}(w-2)^2,\quad L_{\rm val}=\tfrac14(w-1)^2
\]
\[
w_{t+1}=w_t-\tfrac38\,\tfrac43(w_t-2)=\tfrac12 w_t+1
\]

@motion

```python
train = [(-1, -2), (0, 0), (1, 2)]
validation = [(-0.5, -0.5), (0.5, 0.5)]

def mse(weight, rows):
    return sum((weight*x - y)**2 for x, y in rows) / len(rows)

w = 0.0
best = (float("inf"), None)
for step in range(6):
    valid_loss = mse(w, validation)
    if valid_loss < best[0]:
        best = (valid_loss, w)
    print(step, round(w, 4), round(mse(w, train), 4), round(valid_loss, 4))
    gradient = sum(2*(w*x - y)*x for x, y in train) / len(train)
    w -= (3/8) * gradient

assert best == (0.0, 1.0)
```

After one update, \(w=1\) and validation error reaches zero. At the second update training error improves to \(1/6\) while validation error rises to \(1/16\). Keeping the checkpoint with the smallest training loss would miss the best checkpoint for the measured validation objective. A pair of curves points you toward an investigation; it takes knowledge of how the data were collected to diagnose the cause. Here the cause is known because we built it into the experiment.

## A protocol for evaluating the full network

Record the loss of a simple baseline and a snapshot of initial weights before updating. Keep the data split fixed when comparing learning rates so the change has an interpretable cause. When choosing the step with the smallest validation error, save **the weight values at that step**. A list of references to live weights would make your “best” checkpoint change as training continues. [Stanford notes on monitoring learning and validation](https://cs231n.github.io/neural-networks-3/)

If a device takes repeated measurements of the same part, keep all measurements of that part in one split. Otherwise the evaluation may reward recognition of an object already seen. Reserve fresh test data for the final estimate after choosing architecture, learning rate and stopping time. Report sample counts, sampling conditions and loss units. A mean of \(0.01\) on a tiny set and a sum of \(0.01\) across a large one carry very different information. [Dive into Deep Learning on generalization](https://d2l.ai/chapter_linear-regression/generalization.html)

## What changes if the sum loss becomes a mean?

For a fixed batch of four, the mean divides every data gradient by four. To reproduce one plain gradient descent update, use four times the sum-loss learning rate with the mean. This comparison assumes identical starting weights, no additional penalty and no adaptive optimizer.

<details>
<summary>Check your understanding</summary>

A weight has a gradient of −2 and a learning rate of 0.05. How does a gradient descent step change it?

**It increases by 0.1**. Subtracting the learning rate times a negative gradient increases the weight by 0.1.

</details>
