"""Small causal attention head. Run with Python 3. No dependencies."""
from math import exp, sqrt, isclose

def project(x):
    a, b, c = x
    return (c, a), (a, b), (b, c)


def attend(query, keys, values):
    scores = [sum(x*y for x,y in zip(query, key)) / sqrt(len(query))
              for key in keys]
    top = max(scores)
    weights = [exp(s-top) for s in scores]
    total = sum(weights)
    return tuple(sum(w*v for w,v in zip(weights, column))/total
                 for column in zip(*values))


def full(tokens):
    q, k, v = zip(*(project(x) for x in tokens))
    return [attend(query, k[:i+1], v[:i+1]) for i, query in enumerate(q)]


class Head:
    def __init__(self):
        self.reset()

    def reset(self):
        self.keys, self.values = [], []

    def append(self, chunk, *, wrong_mask=False):
        past = len(self.keys)
        queries = []
        for token in chunk:
            q, k, v = project(token)
            queries.append(q)
            self.keys.append(k)
            self.values.append(v)
        start = 0 if wrong_mask else past
        return [attend(q, self.keys[:start+i+1], self.values[:start+i+1])
                for i, q in enumerate(queries)]


if __name__ == "__main__":
    xs = [(1, 0, 1), (0, 1, 2), (1, 1, 0)]
    model = Head()
    for i, token in enumerate(xs):
        row = model.append([token])[0]
        assert row == full(xs[:i+1])[-1]
        print(i+1, tuple(round(x, 3) for x in row))
    model.reset()
    assert model.append(xs[:1]) + model.append(xs[1:]) == full(xs)
    model.reset()
    model.append(xs[:2])
    assert model.append(xs[2:], wrong_mask=True)[0] != full(xs)[-1]
    for c in (0, 1, 2):
        model.reset()
        model.append(xs[:2])
        model.values.reverse()
        token = (1, 1, c)
        swapped = model.append([token])[0]
        baseline = full(xs[:2]+[token])[-1]
        matched = all(isclose(a,b) for a,b in zip(swapped,baseline))
        assert matched == (c == 1)
    print("Incremental and full outputs match. Deliberate faults checked.")
