"""Scalar differentiation and a trainable 3-4-4-1 network. Run with Python 3."""
import math
from random import Random


class Value:
    def __init__(self, data, parents=(), op=""):
        self.data = float(data)
        self.grad = 0.0
        self.parents = parents
        self.op = op

    @staticmethod
    def wrap(x):
        return x if isinstance(x, Value) else Value(x)

    def __add__(self, other):
        other = self.wrap(other)
        return Value(self.data + other.data, ((self, 1), (other, 1)), "+")

    def __mul__(self, other):
        other = self.wrap(other)
        return Value(self.data * other.data,
                     ((self, other.data), (other, self.data)), "*")

    __radd__ = __add__
    __rmul__ = __mul__

    def __neg__(self):
        return self * -1

    def __sub__(self, other):
        return self + -self.wrap(other)

    def __rsub__(self, other):
        return self.wrap(other) + -self

    def __pow__(self, exponent):
        local = exponent * self.data ** (exponent - 1) if exponent else 0
        return Value(self.data ** exponent, ((self, local),), "pow")

    def __truediv__(self, other):
        return self * self.wrap(other) ** -1

    def __rtruediv__(self, other):
        return self.wrap(other) * self ** -1

    def tanh(self):
        t = math.tanh(self.data)
        return Value(t, ((self, 1 - t*t),), "tanh")

    def exp(self):
        e = math.exp(self.data)
        return Value(e, ((self, e),), "exp")

    def log(self):
        return Value(math.log(self.data), ((self, 1 / self.data),), "log")

    def relu(self):
        return Value(max(0, self.data), ((self, float(self.data > 0)),), "relu")

    def backward(self):
        order, seen = [], set()

        def visit(node):
            if node in seen:
                return
            seen.add(node)
            for parent, _ in node.parents:
                visit(parent)
            order.append(node)

        visit(self)
        self.grad = 1.0
        for node in reversed(order):
            for parent, local in node.parents:
                parent.grad += node.grad * local


class Module:
    def zero_grad(self):
        for p in self.parameters():
            p.grad = 0.0


class Neuron(Module):
    def __init__(self, size, rng):
        self.weights = [Value(rng.uniform(-1, 1)) for _ in range(size)]
        self.bias = Value(0)

    def __call__(self, inputs):
        total = sum((w*x for w, x in zip(self.weights, inputs)), self.bias)
        return total.tanh()

    def parameters(self):
        return [*self.weights, self.bias]


class Layer(Module):
    def __init__(self, size, width, rng):
        self.neurons = [Neuron(size, rng) for _ in range(width)]

    def __call__(self, inputs):
        return [neuron(inputs) for neuron in self.neurons]

    def parameters(self):
        return [p for neuron in self.neurons for p in neuron.parameters()]


class MLP(Module):
    def __init__(self, sizes, seed=7):
        rng = Random(seed)
        self.layers = [Layer(n, m, rng) for n, m in zip(sizes, sizes[1:])]

    def __call__(self, inputs):
        for layer in self.layers:
            inputs = layer(inputs)
        return inputs[0]

    def parameters(self):
        return [p for layer in self.layers for p in layer.parameters()]


samples = [[2, 3, -1], [3, -1, 0.5], [0.5, 1, 1], [1, 1, -1]]
targets = [1, -1, -1, 1]


def batch_loss(model):
    return sum((model(x) - y)**2 for x, y in zip(samples, targets))


def train(net, steps=80, rate=0.05):
    for _ in range(steps):
        loss = batch_loss(net)
        net.zero_grad()
        loss.backward()
        for p in net.parameters():
            p.data -= rate * p.grad
    return [net(x).data for x in samples]


if __name__ == "__main__":
    x = Value(3)
    (x*x + x).backward()
    assert x.grad == 7
    model = MLP([3, 4, 4, 1])
    assert len(model.parameters()) == 41
    predictions = train(model)
    print("Predictions:", [round(v, 3) for v in predictions])
    print("Squared error sum:", sum((v-y)**2 for v, y in zip(predictions, targets)))
