# What does a derivative measure?

Measure sensitivity to a small change, then test where a tangent works and where a single slope breaks down.

<h2 id="worked-example">How steep is the ground under your feet?</h2>

A friend says a trail climbs six metres. Can you tell how steep it is? You also need the horizontal distance. Imagine walking two metres horizontally and climbing two, then walking another two and climbing four. The average slope on the first stretch is one. On the second it is two.

@photo A miniature rock hillside with a taut cord between two brass survey markers. | The straight cord measures a slope between two markers. To estimate the slope at one marker, bring the measuring points closer to it.

Give the model a height in metres of \(h(x)=100+0.5x+0.25x^2\). At positions zero, two and four the heights are 100, 102 and 106 metres. Keep one foot at position two and move the second marker towards it. Will the measured slope settle near one, near two, or somewhere between them?

@example-motion

```python
def height(x):
    return 100 + 0.5*x + 0.25*x*x

x = 2.0
for step in (2, 1, 0.2, 0.01):
    slope = (height(x + step) - height(x)) / step
    print(step, round(slope, 4))
```

The ratios settle towards 1.5 vertical metres per horizontal metre. Later we ask the same question in different units. How much does the loss change when we nudge one weight and keep the other weights fixed?

## Write your first calculation in Python

Imagine a dial that changes a number on a screen. Before asking a network to adjust thousands of dials, let's measure the effect of just one. Copy any example into its own Python 3 file called `lesson.py` and run `python lesson.py`. You can also make the measurements in the interactive graph below.

Later sections use the [companion Python lab](/articles/code/neural-networks/neural_lab.py). Save it next to your script whenever an example imports `neural_lab`. Two optional comparisons in section six also require PyTorch.

```python
x = 3
y = 3 * x**2 - 4 * x + 5
print(y)  # 20
```

The first line gives the name `x` to the number 3. On the second line, Python evaluates the expression to the right of `=` and stores the result under `y`. The operator `**` raises a number to a power, and `*` multiplies. Python applies the exponent first, then multiplication, followed by addition and subtraction. The call `print(y)` displays 20. Anything after `#` on that line is a comment for the reader.

## Give the calculation a name

Here is the same rule in mathematical notation. The input is \(x\), and \(f(x)\) is the value the function returns for that input. Squaring \(x\) means multiplying it by itself.

\[
f(x)=3x^2-4x+5
\]

To check that the equation and code agree, substitute 3 everywhere you see \(x\), including in the term being subtracted.

\[
f(3)=3\cdot 3^2-4\cdot 3+5\allowbreak=27-12+5=20
\]

```python
def f(x):
    return 3 * x**2 - 4 * x + 5

print(f(3), f(4))  # 20 37
```

The keyword `def` defines a function named `f`. The name in parentheses is a local input that gets a value each time you call the function. The definition line ends with a colon, and the indentation puts the next line inside the function. The keyword `return` sends the computed value back to the caller, where you can print it or use it in another calculation.

## Measure the change between two points

Turn the dial from 3 to 3.1. Call this small input change \(h=0.1\). The output moves from 20 to 21.43. To compare steps of different sizes, divide the **change in output** by the **change in input**. This gives the slope of the line through the two points, called a secant.

\[
m_h=\frac{f(x+h)-f(x)}{h}
\]

\[
m_{0.1}=\frac{21.43-20}{0.1}=14.3
\]

```python
def f(x):
    return 3 * x**2 - 4 * x + 5

x = 3
h = 0.1
slope = (f(x + h) - f(x)) / h
print(round(slope, 2))  # 14.3
```

Parentheses group the entire numerator before `/` divides it by the step. The expression `round(slope, 2)` rounds the displayed value to two decimal places. Before moving anything in the graph, predict what will happen if you keep the point at 3 and reduce the step to \(0.01\).

@lab Secants and tangents

## What does a tangent leave out?

At 3 the slope is 14. A step of one tenth predicts a rise of 1.4, yet the curve rises by 1.43. Where did the extra three hundredths come from? Draw a straight line along a curved rail. The gap opens as you walk away from the point of contact. For this quadratic we can account for it exactly.

\[
f(x+h)=f(x)+(6x-4)h+3h^2
\]

Keep the step fixed and move the point. The error in the predicted **output change** stays at \(3h^2\), while the error in the measured **slope** is \(3h\). At 3 with a step of 0.01 the tangent predicts a rise of 0.14 and curvature adds just 0.0003. Remember the units when we reach training. A gradient measures sensitivity. A learning rate turns that measurement into a step.

## Follow the secant to the derivative

The secant slope approaches 14. To see why, expand the square in \(f(x+h)\), then subtract \(f(x)\). All terms that do not contain \(h\) cancel.

\[
f(x+h)-f(x)=6xh+3h^2-4h
\]

As long as \(h\ne0\), we can divide all three terms by it. The slope becomes \(6x+3h-4\). As the step approaches zero, the \(3h\) term vanishes. The symbol \(\lim\) describes this limit. The **derivative** \(f'(x)\) is the slope of the tangent at the point.

\[
f'(x)=\lim_{h\to0}\frac{f(x+h)-f(x)}{h}\allowbreak=6x-4
\]

At \(x=3\) we get \(6\cdot3-4=14\). At zero we get \(-4\), so a small positive push lowers the output. Move the point to either side of \(x=\tfrac{2}{3}\) and watch the sign change. On a computer, an extremely small step can lose accuracy when two nearly equal numbers are subtracted. We'll use finite steps as independent checks on our derivatives.

## From a tangent to a calibration decision

Suppose a sensor reports voltage as temperature changes. A technician records “the slope is 2”. The missing units matter. Is that volts per degree or degrees per volt? A derivative carries output units divided by input units. Record temperature in tenths of a degree and its numerical sensitivity changes, even though the sensor behaves exactly as it did before. Remember this when comparing gradients on features measured in metres and millimetres.

Consider an ideal sensor with \(V(T)=0.01T^2\) volts. At ten degrees its sensitivity is \(0.2\) volts per degree. A thermometer uncertainty of half a degree suggests a voltage change of about \(0.1\) volts. Direct evaluation gives a rise of \(0.1025\) at the upper endpoint and a fall of \(0.0975\) at the lower endpoint. The asymmetry measures what the local linear prediction left out.

## A corner that fools a numerical test

Now let the readout show the **magnitude** of calibration error, \(g(x)=|x|\). Moving right from zero raises the output by one unit per unit of input. Approaching zero from the left lowers it at the same rate. For an ordinary derivative at an interior point the two limiting slopes must agree. Yet the line connecting symmetric samples is horizontal at every step size. [OpenStax on defining the derivative](https://openstax.org/books/calculus-volume-1/pages/3-1-defining-the-derivative)

@motion

```python
def error(x):
    return abs(x)

for h in (1.0, 0.1, 0.01):
    left = (error(0) - error(-h)) / h
    right = (error(h) - error(0)) / h
    central = (error(h) - error(-h)) / (2 * h)
    print(h, left, right, central)  # -1, +1, 0 at every step size
```

Shrink the step tenfold. All three readings stay put. Replace the function with \(g(x)=x^2\) and repeat. The left slope becomes \(-h\) and the right slope \(h\), so both now converge to zero. This distinguishes a genuine zero derivative from two sides that cancel in a symmetric test. You will need that distinction when you check a kinked activation in part six. [Local linear approximations](https://openstax.org/books/calculus-volume-1/pages/4-2-linear-approximations-and-differentials)

## Does zero slope mean I have found the best solution?

The quadratic here has positive curvature, so its stationary point is a minimum. Compare it with \(x^3\) at zero. Its derivative vanishes while the function increases through the point. Examine neighbouring values or curvature before drawing a conclusion.

<details>
<summary>Check your understanding</summary>

At \(x=0\) the slope is \(-4\). How does the output change approximately if we increase the input by \(0.01\)?

**It falls by about 0.04**. Multiply the slope by the input step to get about −0.04. The sign gives the direction.

</details>

You can now measure the effect of one dial. In [section 2](../graph/), the expression has three dials. We'll change one at a time and hold the others fixed.
