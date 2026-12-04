# Start at one and follow the arrow

Unpack a small expression and find what flows back to a variable used twice.

<h2 id="worked-example">One variable with two jobs</h2>

Picture one handle driving two linkages connected to a dial. Nudge the handle and both linkages affect the reading. The same thing happens when a program uses a weight twice. Start with just two numbers so you can account for every contribution on paper before asking Python to do it.

@photo One crank connects to a dial through two mechanical paths. | Follow both paths from the handle to the dial, then read them backward. Both contributions belong to the same handle.

Advance the diagram one step at a time. Addition sends its incoming signal to each input. Multiplication scales each signal by the other input’s saved forward value.

@motion

## Read an operation in two directions

In lesson 4 we called `backward()` and read the weight gradients. Now we will write what happened between that call and its result. The forward pass asks for the value of the loss. The backward pass holds the computation at that point and asks how the loss would respond to a small change in an intermediate value. A bar over a symbol will denote the derivative of the loss with respect to that symbol.

\[
u=ab,\qquad q=u+a,\qquad L=q^2,\qquad \bar v=\frac{\partial L}{\partial v}
\]

## Start at the loss and return to the shared variable

Take a equal to 2 and b equal to 3. The forward values are 6, then 8, then 64. Begin the reverse pass with one because the loss changes one-for-one with itself. Squaring sends 16 back to q. Addition sends that signal both to u and directly to a. The multiply path contributes another 16 times 3 to a. Together the two routes give 64 for a, while b receives 16 times 2, or 32. The equality of the loss and a’s derivative here is a coincidence; change a and compare.

\[
\bar q=2q,\qquad \bar u=\bar q,\qquad
\bar a=\bar q+b\bar u,\qquad \bar b=a\bar u
\]

This is the chain rule. When x feeds an operation v, multiply the gradient arriving at v by the local derivative of v with respect to x. If x feeds several operations, add what comes back from each. A derivative of 64 makes a testable prediction. Hold b fixed and increase a by 0.001. The predicted increase in loss is about 0.064. Evaluating the expression gives 64.064016, with a small difference due to curvature.

\[
\bar x=\sum_{v\,:\,x\to v}\bar v\,\frac{\partial v}{\partial x}
\]

@lab One step backward

## Which question does a gradient answer?

A variable x has two outputs, its square and three times its value. We want the sensitivity of a weighted total of those outputs. The two numbers supplied at the outputs specify the weights of that total. This lets us propagate a short signal even when a network produces a long output vector.

```python
import torch

x = torch.tensor(2.0, requires_grad=True)
outputs = (x.square(), 3 * x)
seeds = (torch.tensor(5.0), torch.tensor(-2.0))
(g,) = torch.autograd.grad(outputs, x, grad_outputs=seeds)
print(g.item())  # 14.0
```

At x=2 the result is 5×4−2×3=14. Set the second signal to zero. That branch stops contributing while every forward value stays the same.

## When can a correct signal disappear?

In q=ab+a temporarily take q itself as the loss so you can inspect the branches before squaring. Overwriting the derivative of a with the last assignment would lose one contribution. Adding them explains an apparently suspicious result.

```python
for b in (-1, 3):
    from_product = b
    from_direct_use = 1
    print(b, from_product + from_direct_use)
```

At b=−1 the branches cancel exactly. At b=3 their sum is four. Restoring the square multiplies this sum by 2q. This separates cancellation between local paths from a zero signal arriving from a later layer.

For the computational graph and the forward values retained during execution, see [PyTorch’s autograd notes](https://docs.pytorch.org/docs/stable/notes/autograd.html).

**Check your understanding** · Can you process a variable as soon as its first returning signal arrives?

<details><summary>Read the reasoning</summary>

You can propagate each partial contribution separately. If processing each node once, wait for every node that used it during the forward pass. Reverse topological order gives precisely that guarantee.

</details>

## Ask PyTorch to check each node

```python
import torch

a = torch.tensor(2., dtype=torch.float64, requires_grad=True)
b = torch.tensor(3., dtype=torch.float64, requires_grad=True)
u = a * b
q = u + a
loss = q.square()
print([v.item() for v in torch.autograd.grad(loss, (q, u, a, b))])
# [16.0, 16.0, 64.0, 32.0]
```

Setting `requires_grad=True` records operations. The call to `autograd.grad` returns the requested derivatives in the order supplied. With `loss.backward()`, leaf gradients such as `a.grad` accumulate across calls; call `q.retain_grad()` before backward to inspect `q.grad` on an intermediate. In these labs the manual side runs in your browser. References were saved from float64 PyTorch runs at the same settings and can be regenerated with the included Python file. [Autograd tutorial](https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html)

Next we replace the expression with a character network. Each example contains a two-character context and one target. Gradients travel in reverse order, starting in [the loss article](/articles/manual-backpropagation/loss/) at the last value the forward pass computed.
