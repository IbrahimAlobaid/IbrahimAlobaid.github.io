"""Information flow in a causal Transformer. Positions are one-based."""
def paths(size, depth, offsets, source=1):
    counts = [int(t == source) for t in range(1, size + 1)]
    for _ in range(depth):
        counts = [sum(counts[t - j] for j in offsets if j <= t)
                  for t in range(size)]
    return counts


def edges(size, width):
    k = min(size, width)
    return size * k - k * (k - 1) // 2


if __name__ == "__main__":
    assert paths(5, 2, range(5))[-1] == 5
    assert edges(6, 6) == 21 and edges(6, 3) == 15
    assert paths(8, 3, range(3))[-1] == 0
    for depth in (1, 2, 3):
        row = paths(8, depth, (0, 1, 2, 4))
        print(depth, row)
        assert row[-1] == (6 if depth == 3 else 0)
