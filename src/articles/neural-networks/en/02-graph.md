# From expression to computation graph

Turn an expression into nodes and edges, then use its gradient to predict the effect of changing several inputs.

<h2 id="worked-example">A print order makes the graph visible</h2>

Five booklets need four sheets each, with three spare sheets for the order. Twenty-three sheets is a quick answer. Then the printer asks a different question. What happens if the customer changes one thing? Keeping the route to the answer makes that question much easier.

@photo Paper strips feed a pair of brass gears before a separate roll joins the output. | Think of the gears as the multiplication station. The extra strip joins after the sheets for the copies have already been counted.

Write \(S=pc+r\), where \(p\) is sheets per booklet, \(c\) is copies and \(r\) is the reserve. A sixth copy needs four more sheets. Return to the original order and add one sheet to each booklet instead. Now you need five more. Starting from the same order each time isolates the effect of the adjustment.

@example-motion

```python
def order(sheets, copies, spare=3):
    used = sheets * copies
    return used + spare

original = order(4, 5)
for sheets, copies in [(4, 5), (4, 6), (5, 5)]:
    total = order(sheets, copies)
    print(total, total - original)
```

Changing both inputs gives a third case. Six copies of five sheets, plus three spares, makes 33. The increase is ten sheets; one of those is the new sheet in the new copy. Try adding that case to the program.

## Change one input and hold the others fixed

The first function took a single number. Now imagine a bill with three inputs: the number of items, their unit price, and a delivery fee. Increasing the fee affects the bill differently from increasing the price. Let's call the inputs \(a,b,c\), the product \(e\), and the final total \(d\). Each step now has a name.

\[
e=ab,\qquad d=e+c
\]

Use signed numbers so that the direction of each effect is easy to see. At \(a=2\), \(b=-3\), and \(c=10\), the product is \(e=-6\) and the total is \(d=4\). Python requires an explicit multiplication sign between the inputs.

```python
def total(a, b, c):
    e = a * b
    return e + c

a, b, c = 2, -3, 10
print(total(a, b, c))  # 4
```

The assignment `a, b, c = 2, -3, 10` pairs each name with its value in order. The function call passes the three arguments in that same order. Keep this expression handy. In the next section we'll extend it by one operation.

## Read the partial derivative from the operation

Increase \(a\) from 2 to 2.1 and hold the other two inputs fixed. The output becomes 3.7. The following ratio measures the effect of changing \(a\) alone. We call its local value the **partial derivative** \(\frac{\partial d}{\partial a}\). The numerator names the output we observe, and the denominator names the input we move.

\[
\frac{3.7-4}{2.1-2}=-3
\]

Why does the answer equal \(b\)? Every increase in \(a\) is multiplied by \(b\) on its way to the output. Moving \(b\) instead scales its change by \(a\). Any change in \(c\) is simply added to the total. Collect these slopes in input order to obtain the **gradient**, written with the symbol \(\nabla\).

\[
\frac{\partial d}{\partial a}=b,\qquad
\frac{\partial d}{\partial b}=a,\qquad
\frac{\partial d}{\partial c}=1
\]

\[
\nabla d=(b,a,1)=(-3,2,1)
\]

```python
a, b = 2, -3

gradient = [b, a, 1]
print(gradient[0])  # -3
print(gradient[2])  # 1
```

Square brackets `[]` group items into a **list**. Python counts from zero, so `gradient[0]` selects the first entry. In the lab, change \(b\), then predict the new derivative with respect to \(a\) before you read it.

@lab A function with three dials

## What if two dials move together?

At the starting point, increasing \(a\) by \(0.1\) lowers the output by \(0.3\). Increasing \(b\) by \(0.1\) raises it by \(0.2\). Add the effects and try both moves. The prediction is \(-0.1\) and the actual change is \(-0.09\). Expand the product to find the missing term.

\[
\Delta d=b\,\Delta a+a\,\Delta b+\Delta c+\Delta a\,\Delta b
\]

The first three terms use sensitivities at the starting point. The last appears because the extra items were purchased at a price that also changed. Halve both moves and their interaction falls to a quarter of its former size. Try this when investigating whether a discrepancy comes from a faulty derivative or a large test step.

## Keep the path that produced the number

The graph records something a calculator forgets when it displays 4. The result came from an addition, and one input to the addition came from a multiplication. Each value is a **node**. Each time a value is used, it has a connection to the result that uses it. Following the connections from inputs to output is the **forward pass**. We can store a node's value together with references to its inputs.

```python
class Node:
    def __init__(self, data, parents=()):
        self.data = data
        self.parents = parents

a_node = Node(2)
b_node = Node(-3)
e_node = Node(a_node.data * b_node.data, (a_node, b_node))
d_node = Node(e_node.data + 10, (e_node, Node(10)))
print(d_node.data, d_node.parents[0].data)  # 4 -6
```

The keyword `class` defines a type called `Node`. When `Node(2)` runs, `__init__` initializes the new node. The name `self` refers to that particular object. The dot in `self.data` accesses a value belonging to it. The default argument `parents=()` gives a new leaf an empty **tuple**, an ordered, fixed collection. The expression `d_node.parents[0].data` follows the first connection and reads the number at its other end.

<details><summary>Optional challenge if you know the differentiation rules</summary>

Find the partial derivatives of this function at \((2,3,4)\). When differentiating with respect to \(a\), terms involving only \(b\) or \(c\) are constant.

\[
g(a,b,c)=-a^3+\sin(3b)\allowbreak-\frac{1}{c}+b^{2.5}-\sqrt{a}
\]

In order, the derivatives are \(-3a^2-\frac{1}{2\sqrt a}\), \(3\cos(3b)+2.5b^{1.5}\), and \(\frac{1}{c^2}\). Evaluating in radians gives approximately \((-12.35355,10.25699,0.0625)\). In section 6 you'll check individual components using central differences.

</details>

## Reading a height map in any direction

Think of the output as the height of a surface. A partial derivative measures your climb along one coordinate axis. You can also walk diagonally. At \(a=2,b=-3,c=10\) the gradient is \((-3,2,1)\). Multiply each component by the change in its corresponding input and sum. This inner product gives the first-order prediction for any proposed displacement.

\[
d(p+t v)\approx d(p)+t\,\nabla d(p)\cdot v
\]

If \(v\) is velocity, \(t\) measures time. To ask for the slope **per unit distance**, divide the direction vector by its length first. Walking the same path twice as fast doubles your climb per second without changing the steepness of the terrain. [OpenStax on directional derivatives and unit vectors](https://openstax.org/books/calculus-volume-3/pages/4-6-directional-derivatives-and-the-gradient)

## Two inputs whose first-order effects cancel

Hold \(c\) fixed, change \(a\) by \(2t\) and \(b\) by \(3t\). The linear effects are \(-6t\) and \(+6t\). The predicted net change is zero. Will the output stay at 4 forever? Expand the product before you run the experiment.

\[
(2+2t)(-3+3t)+10=4+6t^2
\]

@motion

```python
def total(a, b, c):
    return a * b + c

for t in (0.1, 0.05, 0.025):
    change = total(2 + 2*t, -3 + 3*t, 10) - total(2, -3, 10)
    linear = (-3) * (2*t) + 2 * (3*t)
    print(t, round(linear, 6), round(change, 6))
```

At \(t=0.1\) the output rises by \(0.06\). Halve the step and the rise becomes \(0.015\). The gradient describes the start of the walk. The quadratic term explains what happens farther out. When annotating a graph, keep separate spaces for the value travelling forward and the sensitivity returning from the output. A large forward value can have a small or zero returning gradient. [Stanford notes on computation graphs and local gradients](https://cs231n.github.io/optimization-2/)

## Does the graph decide which variables are learned?

The graph records dependencies. The training program chooses which parameters to update. A sensor reading can have a large gradient while remaining fixed during optimization; its gradient tells you about sensitivity to that reading.

<details>
<summary>Check your understanding</summary>

For \(d=ab+c\), what happens if we increase \(c\) by one and hold \(a\) and \(b\) fixed?

**The output increases by one**. The final term enters through addition, so the output's derivative with respect to it is 1.

</details>

We now have both a result and its history. In [section 3](../backprop/), we'll start at the output and follow those connections backward to find the effect of a distant input.
