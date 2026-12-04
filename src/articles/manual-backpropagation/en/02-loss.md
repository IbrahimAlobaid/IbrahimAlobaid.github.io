# From loss to character scores

Reverse the log, normalization and exponential, then condense them into one line.

<h2 id="worked-example">What does the correct letter ask the model to do?</h2>

Imagine predicting the next letter of a name. Raising one score takes probability from other letters because the probabilities must sum to one. Training therefore sends a signal to every output score even when the example names only one correct letter.

@photo Four input levers beside a panel showing bars of different heights. | Compare each lever with its bar. A score can move independently, while the corresponding probability depends on the other scores.

Start the animation with two equal scores and choose the first letter as the target. A negative derivative tells gradient descent to raise its score. The positive derivative pushes its rival down.

@motion

## Turn character predictions into one loss

Before differentiating, follow one context forward. Look up each character in the embedding table C to get a vector of two numbers. Put the two vectors side by side to get four numbers. The first layer maps those four numbers to two, followed by batch normalization and the tanh activation. The output layer produces four scores for the next character. Here we work back from the loss to those scores. The next articles continue toward the inputs.

The small network has four symbols with zero-based indices: dot, a, b and c. Batch A contains contexts `.a`, `aa` and `ab`, with targets `a`, `b` and dot respectively. Its logit matrix has three rows and four columns. Subtract the row maximum, exponentiate, normalize by the row sum and take the log probability of the observed target. With variance correction 1 the mean of the three losses is approximately 1.326826.

\[
k_j=e^{z_j-m},\qquad S=\sum_j k_j,\qquad p_j=k_j/S
\]
\[
L=-\frac{1}{B}\sum_{i=1}^B\ln p_{i,y_i}
\]

## Reverse the log and the denominator

Think about a single row. The gradient of `logp` is zero except at the target, which gets −1/B. Divide this signal by the probability to reverse the logarithm. Let r be the reciprocal of S. Every probability multiplies its k by the same r, so r receives a sum of four contributions. Each k in turn receives a direct contribution through the numerator and a second through the denominator. Select the nodes in sequence and inspect the target entry and one of its neighbors.

\[
\bar r=\sum_j k_j\bar p_j,\qquad
\bar S=-\bar r/S^2,\qquad
\bar k_j=r\bar p_j+\bar S
\]

The exponential multiplies the upstream gradient by k. The subtracted maximum receives the negative sum of the row’s shifted gradients. That sum is mathematically zero: adding a constant to all scores leaves the probabilities unchanged. Floating-point arithmetic can leave a small residual; the expanded reverse pass routes it through the index that supplied the maximum.

@lab Dissect the batch loss

## When the target is a distribution

Suppose a label assigns probabilities 0.8, 0.1 and 0.1 to three letters. The model predicts 0.5, 0.3 and 0.2. You can work out the correction by eye. Here we test the difference between the distributions for one example with equal class weights.

```python
import torch
import torch.nn.functional as F

p = torch.tensor([[0.5, 0.3, 0.2]], dtype=torch.float64)
target = torch.tensor([[0.8, 0.1, 0.1]], dtype=p.dtype)
scores = p.log().requires_grad_()
(g,) = torch.autograd.grad(F.cross_entropy(scores, target), scores)
torch.testing.assert_close(g, p - target)
print(g)
```

The entries are −0.3, 0.2 and 0.1. Their sum is zero because adding the same constant to every score leaves the distribution unchanged. This is a useful check, although doubling every derivative would also preserve the zero sum.

## When scores are far apart

Try scores of 1000 and −1000 with the second letter as the target. Its probability is so small that taking a logarithm after materializing that probability can encounter a floating-point zero. Compute the loss directly by subtracting the target score from a stable log-sum-exp.

```python
import torch
import torch.nn.functional as F

scores = torch.tensor([[1000., -1000.]])
target = torch.tensor([1])
loss = torch.logsumexp(scores[0], dim=0) - scores[0, 1]
torch.testing.assert_close(loss, F.cross_entropy(scores, target))
print(loss.item())  # 2000.0
```

The loss stays finite at roughly 2000. The library function accepts raw scores. Feeding it probabilities after softmax changes the function being differentiated.

For class-index targets, probability targets and weighting rules, see [PyTorch’s CrossEntropyLoss documentation](https://docs.pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html).

**Check your understanding** · Duplicate every example and take the mean loss. What happens to a shared weight’s gradient?

<details><summary>Read the reasoning</summary>

Each copy gets half the original row’s contribution and there are two copies, restoring the same weight gradient if other computations stay fixed. A model using corrected batch variance also needs to account for the changed variance divisor.

</details>

## Collapse the paths into one rule

\[
\frac{\partial L}{\partial z_{ij}}=\frac{p_{ij}-\mathbf{1}_{j=y_i}}{B}
\]

In the first row of batch A the correct letter a has probability about 0.308411. Its logit derivative is (0.308411 − 1) / 3, approximately −0.230530. Stepping against this gradient increases the score. Other letters have positive gradients and the row sums to zero. Switch batches, then try omitting the mean: signs stay correct but magnitudes become three times too large.

```python
import torch
import torch.nn.functional as F

z = torch.tensor([[0., 0.], [0., 0.]], requires_grad=True)
y = torch.tensor([0, 1])
manual = (z.softmax(1) - F.one_hot(y, 2)) / len(y)
auto, = torch.autograd.grad(F.cross_entropy(z, y), z)
print(manual.tolist())  # [[-0.25, 0.25], [0.25, -0.25]]
print(torch.allclose(manual, auto))
```

We now have one derivative per score. Next, [reverse the linear layer](/articles/manual-backpropagation/linear/) to find the weights that produced those scores.
