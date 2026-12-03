# How does a program differentiate?

Build a small differentiation engine and investigate what happens when a connection is cut or a value is reused.

<h2 id="worked-example">One value can appear in several places</h2>

Write a three on a single slip of paper. Add the number to itself, then multiply the result by the number on the slip. You get eighteen. Now erase the three and write 3.1. Every use of that slip sees the same correction. This is the identity an automatic differentiation engine must remember.

@photo Two threads from one spool run through separate labelled pegs and meet at a ring. | The little tags preserve the route. The program similarly records which operation created each value and where that value was used again.

With \(u=x+x\) and \(y=ux\), multiplication sends a direct contribution of \(u=6\) to \(x\). It also sends \(x=3\) to \(u\). That contribution travels back along **both** inputs of the addition. At the original slip, add six, three and three. Twelve is the derivative at three. Keeping only the last contribution would discard part of the computation.

@example-motion

```python
def forward(x):
    doubled = x + x
    return doubled * x

x, h = 3.0, 0.001
direct, via_left, via_right = x + x, x, x
measured = (forward(x + h) - forward(x - h)) / (2*h)
print(direct + via_left + via_right, round(measured, 6))
```

A quick pencil test: changing three to 3.1 gives 19.22, an increase of 1.22. The slope predicts an increase of roughly 1.2 for that step. A smaller step brings the estimate closer to the derivative.

## Store what each connection needs on the way back

In section 2 we stored references to each node's inputs. In section 4 we differentiated a neuron by hand. Combine those ideas. When a multiplication creates a node, store each input together with the **local derivative** with respect to it. On the way back, multiply the incoming gradient by this saved slope. The operation can pass gradients to its inputs without knowing the rest of the network.

\[
z=uv,\qquad \frac{\partial z}{\partial u}=v,\qquad
\frac{\partial z}{\partial v}=u
\]

Download [the Python lab file](/articles/code/neural-networks/neural_lab.py) and put it next to `lesson.py`. The statement `from neural_lab import Value` imports the node type `Value` from that file. Run the snippets in this section in order.

```python
from neural_lab import Value

x = Value(3)
square = x * x
y = square + x
print(square.data, y.data)  # 9.0 12.0
print(square.parents[0][1], square.parents[1][1])  # 3.0 3.0
```

Multiplying two `Value` objects calls the method `__mul__`. Adding them calls `__add__`. Each method returns a node containing a result and its connections. In `square.parents[0][1]`, the first index selects the first connection, and the second index selects its stored slope. The multiplication keeps two connections even though the same object fills both input positions.

## Add all the paths back to a value

Consider \(y=x^2+x\). The addition sends one contribution of 1 directly to \(x\). The multiplication sends two more, each equal to the other factor \(x\). The derivative is the sum of all three. Differentiate first and then substitute the number to see how the general rule gives a slope at a particular point.

\[
\frac{dy}{dx}=x+x+1=2x+1,\qquad
\left.\frac{dy}{dx}\right|_{x=3}=7
\]

In Python, `+=` adds a new value to the one already stored. Each node accumulates gradients this way because several connections can carry contributions back to the same source. In the lab, predict the running total before each click, then change \(x\) and check the rule again.

@lab Three paths to one value

## Visit a node once and count every use

Imagine erasing one of the two backward links from the square to \(x\). A traversal could still reach every node. The forward value at \(x=3\) would still be 12. But dropping one multiplication contribution gives a backward result of 4. A test that only checks the forward output would miss the bug.

The engine therefore keeps two collections. The visited set prevents repeated **execution** of a node. The parent list preserves every **use** of a value, even when the same object appears twice. Try \(y=x+x\) at zero. Its value is zero while each link sends back one, giving a derivative of 2.

## Put the nodes in order

Picture a node whose output splits into two branches that meet again at the final result. Both contributions must arrive before that node passes its gradient back. Build a list in which each node comes before all the results that use it. This is a **topological order**. Reverse the list for the backward pass to start at the output.

```python
from neural_lab import Value

x = Value(3)
y = x*x + x

order = []
seen = set()

def visit(node):
    if node in seen:
        return
    seen.add(node)
    for parent, local in node.parents:
        visit(parent)
    order.append(node)

visit(y)
print([node.data for node in order])  # [3.0, 9.0, 12.0]
```

The expression `set()` creates a collection of visited nodes. The condition `if node in seen` checks membership. The bare `return` ends the current visit if the test succeeds. The call `seen.add(node)` marks a node as visited. A `for` loop repeats its body for each connection, and `parent, local` unpacks the pair into two names. Calling `visit(parent)` inside `visit` is **recursion**. That branch ends at a node with no inputs or a node we've already visited.

The `append` call puts the node at the end of the list **after** its parents have been visited. The expression in square brackets builds a new list containing the nodes' values so we can read the order.

## Run the full backward pass

The `grad` field starts at zero when a node is created. Set it to 1 at the output because the output's derivative with respect to itself is 1. The outer loop walks through the nodes in reverse order. The inner loop processes each connection of the current node.

```python
from neural_lab import Value

x = Value(3)
square = x * x
y = square + x
order = [x, square, y]

y.grad = 1.0
for node in reversed(order):
    for parent, local in node.parents:
        parent.grad += node.grad * local

print(x.grad)  # 7.0
```

This is **automatic differentiation**. The lab file packages the traversal and the loops inside `backward()`. Some engines store a small backward function on each node. In both designs, derivatives multiply along each path and contributions add where paths meet. Try the short method call on a fresh graph whose gradients start at zero.

```python
from neural_lab import Value

x = Value(3)
y = x*x + x
y.backward()
print(x.grad)  # 7.0
```

## A bug that survives a forward-output test

What does the differentiation engine remember beyond a number? Set \(x=3\), compute \(u=x^2\), then form \(u+x\). Try wrapping the number 9 in a fresh node before the addition. Both forward passes return 12. In the second graph the new 9 is an independent leaf. Nothing records how changing \(x\) would change it. The direct addition still contributes 1 while the missing branch would have supplied 6.

@motion

```python
from neural_lab import Value

for keep_history in (True, False):
    x = Value(3)
    square = x * x
    branch = square if keep_history else Value(square.data)
    output = branch + x
    output.backward()
    print(keep_history, output.data, x.grad)
# True  12.0  7.0
# False 12.0  1.0
```

Put the [scalar engine](/articles/code/neural-networks/neural_lab.py) next to this example. Replace 3 with \(-2\) and predict both gradients. The connected result gives \(-3\) and the disconnected version still gives 1. In PyTorch, `detach()` deliberately treats a value as independent of its earlier history. When debugging an unexpected gradient, compare the last node before a suspected break and the first one after it. [PyTorch notes on recording operations](https://docs.pytorch.org/docs/stable/notes/autograd.html)

## When would you propagate a derivative forward?

A thousand weights feed one loss. Reversing from that loss yields sensitivities to all the weights in a backward traversal. Now reverse the shape of the question. One calibration dial feeds a hundred sensor outputs. Carry a pair at each node: its value and its rate of change with the dial. Multiplication \(z=uv\) propagates the derivative as follows.

\[
\dot z=\dot u\,v+u\,\dot v
\]

The dot denotes a derivative in the chosen input direction. Seed the dial with 1 and constants with zero. For \(u=x,\ v=x,\ x=3\), multiplication emits the pair \((9,6)\). All sensors downstream can report their sensitivity in the same pass. Obtaining an entire derivative matrix may require multiple directions or output seeds. The practical choice starts with how many input directions and output combinations you actually need. [Baydin et al. on forward and reverse automatic differentiation](https://jmlr.org/papers/v18/17-468.html)

## When is gradient accumulation intentional?

Several small batches can contribute to one update when the full batch does not fit in memory. To reproduce a mean loss, weight each batch mean by its share of examples. Hold weights fixed across the accumulation and clear parameter gradients before the next group.

<details>
<summary>Check your understanding</summary>

For \(y=x^2+x\) at \(x=3\), what is the gradient after all paths contribute?

**7**. Multiplication sends back two contributions of 3. Addition sends back one direct contribution of 1.

</details>

We tested the engine against a derivative we knew by hand. In [section 6](../operations/), we'll put it through a stronger check by computing the same activation along two different graphs and comparing both derivatives with an independent numerical measurement.
