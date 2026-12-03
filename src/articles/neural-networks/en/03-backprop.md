# Trace the result back to its inputs

Trace a gradient through sums and products, then combine two losses that share one weight.

<h2 id="worked-example">One dial, two contributions</h2>

One dial controls two filling lines. Each tick produces two units on the first line and three on the second. At four ticks they produce eight and twelve, for a total of twenty. To understand the backward pass, keep the machine as it is and change the question from “What came out?” to “How much would the dial change it?”

@photo Two illuminated glass routes join a brass adjusting dial to a single lamp. | Trace both paths from the lamp back to the dial. Each branch carries part of the total sensitivity to their shared input.

Write \(a=2w\), \(b=3w\) and \(y=a+b\). One extra unit on either branch adds one unit to the total. On the way back, multiply that sensitivity by the branch slope. Two comes back along the first branch and three along the second. They meet at \(w\), giving a slope of five. The local prediction is exact even for a larger change here because the relationships are linear.

@example-motion

```python
def output(dial):
    first = 2 * dial
    second = 3 * dial
    return first + second

before, step = 4.0, 0.1
change = output(before + step) - output(before)
print(round(change, 3), round(change / step, 3))  # 0.5, 5.0
```

Try disabling the second branch by setting its multiplier to zero. The numerical measurement then gives a slope of two. A larger network follows the same rule, with each path carrying the product of its local slopes.

## Extend the calculation by one step

We left off at \(e=ab=-6\) and \(d=e+c=4\). Multiply the result by a new number \(f=-2\). Here \(f\) stands for a **number**. Call the final output \(L\). Read these expressions from left to right to reconstruct the graph you'll see in the lab.

\[
e=ab,\qquad d=e+c,\qquad L=df
\]

\[
L=\bigl(2\cdot(-3)+10\bigr)(-2)=-8
\]

```python
a, b, c, f = 2, -3, 10, -2
e = a * b
d = e + c
L = d * f
print(e, d, L)  # -6 4 -8
```

If you increase \(a\) slightly, will \(L\) rise or fall? From the previous section you know the product \(e\) falls. But there is another multiplication by a negative number at the end of the path. Let's trace the effect all the way through.

## Start at the output

The derivative of \(L\) with respect to itself is 1. The final node multiplies \(d\) by \(f\). A small increase in \(d\) is therefore scaled by \(-2\), and a small increase in \(f\) is scaled by 4. These are the local derivatives of the final operation.

\[
\frac{\partial L}{\partial L}=1,\qquad
\frac{\partial L}{\partial d}=f=-2,\qquad
\frac{\partial L}{\partial f}=d=4
\]

Work back to the addition \(d=e+c\). A unit change in \(e\) produces a unit change in \(d\). Each unit change in \(d\) changes \(L\) by \(-2\). Multiply those rates to obtain the effect of \(e\) on the output. This is the **chain rule**. It combines a derivative we already know with the local derivative of the next link.

\[
\frac{\partial L}{\partial e}
=\frac{\partial L}{\partial d}\frac{\partial d}{\partial e}
=(-2)\cdot 1=-2
\]

## Follow the path to the first input

At \(e=ab\), the local slope with respect to \(a\) equals its partner \(b=-3\). The gradient arriving from the output is \(-2\), so the gradient at \(a\) is positive. A push of \(0.01\) at \(a\) becomes \(-0.03\) at \(e\), then \(+0.06\) at \(L\).

\[
\frac{\partial L}{\partial a}
=\frac{\partial L}{\partial e}\frac{\partial e}{\partial a}
=(-2)(-3)=6
\]

Take one backward step at a time in the graph. Before revealing the last two nodes, work out the effect of \(b\). Multiply \(-2\) by its partner \(a=2\) to get \(-4\). The addition passes \(-2\) straight back to \(c\).

@lab A backward pass, step by step

## Which work does the backward pass save?

Cover the input half of the diagram and look at \(d\). Every change that reaches \(L\) through \(d\) is multiplied by the same \(f=-2\). Write that sensitivity on the node once. Both the branch leading to \(e\) and the one leading to \(c\) reuse it. Annotating a graph pays off when many paths share the same final operations.

With a thousand weights and one scalar loss, a central difference takes two forward evaluations per weight checked. A reverse traversal computes all the derivatives after a single forward evaluation. The tradeoff is storage. Multiplication needs the other operand's forward value when the gradient comes back. Section five gives each node a way to remember it.

## Write the backward pass and check it

In the following code, `g_d` denotes the derivative of the final output with respect to `d`. Giving each derivative its own name makes the calculation order visible. Start these backward steps after completing the forward steps above.

```python
a, b, c, f = 2, -3, 10, -2
d = a * b + c

g_L = 1
g_d = g_L * f
g_f = g_L * d
g_e = g_d
g_c = g_d
g_a = g_e * b
g_b = g_e * a
print([g_a, g_b, g_c, g_f])  # [6, -4, -2, 4]
```

Check the result using the method from section 1. Evaluate the output at \(a=2.01\), subtract the original output, and divide by \(0.01\). Python returns 6 after rounding. This check uses the forward calculation independently of the backward rules.

```python
a, b, c, f = 2, -3, 10, -2
L = (a * b + c) * f

h = 0.01
new_L = ((a + h) * b + c) * f
print(round((new_L - L) / h, 4))  # 6.0
```

## Use the gradient to move the result

For now, suppose we want to **increase** the output. Add a small multiple of its derivative to each input \(p\). The symbol \(\eta\) sets the step size. Choose \(0.01\) here.

\[
p_{\mathrm{new}}=p+\eta\,\frac{\partial L}{\partial p}
\]

The inputs become \((2.06,-3.04,9.98,-1.96)\). Run the forward pass again to get \(L_{\mathrm{new}}=-7.286496\), higher than \(-8\). Later, when our output measures an error to minimize, we'll subtract the step.

## One weight receives two different messages

Suppose an instrument converts an input of 2 into a reading \(s=2w\). You want the reading close to 1 and you assign a cost to large weights. Combine those objectives into one loss. A penalty coefficient of one keeps the arithmetic small enough to inspect.

\[
L=(s-1)^2+w^2,\qquad s=2w
\]

At \(w=0.5\) the instrument reads exactly 1. The data branch sends back zero while the penalty sends \(2w=1\). At \(w=0\) the penalty goes quiet and the data branch returns \(-4\). Write down the two messages before adding them. Overwriting one with whichever arrives last would silently discard part of the objective. [Stanford notes on gradients at branches](https://cs231n.github.io/optimization-2/)

@motion

## Locate the balance point before writing an optimizer

The data branch contributes \(2(s-1)\times2\) and the penalty contributes \(2w\), giving a total derivative of \(10w-4\). At \(w=0.4\) the two messages are \(-0.8\) and \(+0.8\). The prediction still has an error, yet neither small move improves the combined objective to first order. The second derivative is 10 everywhere, so this is the unique minimum.

```python
def loss(w):
    return (2*w - 1)**2 + w**2

for w in (0.0, 0.4, 0.5):
    data_grad = 4 * (2*w - 1)
    penalty_grad = 2 * w
    h = 1e-5
    numeric = (loss(w+h) - loss(w-h)) / (2*h)
    assert abs(numeric - data_grad - penalty_grad) < 1e-8
    print(w, round(data_grad, 2), round(penalty_grad, 2), round(loss(w), 3))
```

Replace the penalty with \(\lambda w^2\). The equilibrium becomes \(2/(4+\lambda)\) for \(\lambda\ge0\). Predict the reading when the coefficient is zero, then when it is very large. This decomposition doubles as a diagnostic. If adding a loss term changes none of the gradients, follow the connections from that term back to the parameters. Chapter six of *Deep Learning* develops the same reverse traversal for an entire network. [Deep Learning, chapter six](https://www.deeplearningbook.org/contents/mlp.html)

## Why keep forward values until the backward pass finishes?

Multiplication needs the other operand’s value at the point where the output was computed. Using a weight after an update would combine local rules from different parameter settings. Finish computing the current loss gradient before updating parameters.

<details>
<summary>Check your understanding</summary>

A signal is multiplied by −3 and then by −2. What is the derivative along this path?

**6**. The chain rule multiplies the two local slopes. Two negative factors give a positive product.

</details>

You've differentiated a whole expression using the rules for just two operations. In [section 4](../neuron/), you'll use those same operations to combine two signals, then add one operation that turns the expression into a neuron.
