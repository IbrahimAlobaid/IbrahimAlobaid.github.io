from math import cos, sin, isclose

def rope(x, pos, base=10_000):
    d = len(x)
    assert d > 0 and d % 2 == 0
    out = []
    for j in range(0, d, 2):
        a, b = x[j:j+2]
        angle = pos * base ** (-j / d)
        c, s = cos(angle), sin(angle)
        out.extend([a*c - b*s, a*s + b*c])
    return out

q = [1, 2, 0, 1, 1, 0, 2, 1]
k = [2, 1, 1, 0, 1, 3, 0, 1]

def score(m, n):
    u, v = rope(q, m), rope(k, n)
    return sum(a*b for a, b in zip(u, v))

print(score(4, 1), score(1004, 1001))
assert isclose(score(4, 1), score(1004, 1001),
               abs_tol=1e-10)
