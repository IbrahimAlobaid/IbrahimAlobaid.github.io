"""A character bigram model. Run with Python 3; place names.txt next to this file."""
from collections import Counter, defaultdict
import math
import random
from pathlib import Path

alphabet = ".abcdefghijklmnopqrstuvwxyz"
size = len(alphabet)
toy = ["emma", "ella", "ava"]


def pairs(word):
    if not word or any(c not in alphabet[1:] for c in word):
        raise ValueError("Use a nonempty name with letters a-z.")
    padded = "." + word + "."
    return zip(padded, padded[1:])


def counts(words):
    table = [[0] * size for _ in alphabet]
    for word in words:
        for a, b in pairs(word):
            table[alphabet.index(a)][alphabet.index(b)] += 1
    return table


def probabilities(row, alpha=0):
    if alpha < 0:
        raise ValueError("alpha must be nonnegative")
    total = sum(row) + size * alpha
    return [(n + alpha) / total for n in row] if total else [0.0] * size


def mean_nll(table, observations, alpha=0):
    loss = total = 0
    for row, observed in zip(table, observations):
        for p, frequency in zip(probabilities(row, alpha), observed):
            if frequency:
                if p == 0:
                    return math.inf
                loss -= frequency * math.log(p)
                total += frequency
    if not total:
        raise ValueError("No transitions to score")
    return loss / total


def generate(distributions, rng, limit=40):
    row = 0
    letters = []
    for _ in range(limit):
        row = rng.choices(range(size), weights=distributions[row], k=1)[0]
        if row == 0:
            return "".join(letters)
        letters.append(alphabet[row])
    return "".join(letters) + "…"


def split_names(words, seed=42):
    spellings = sorted(set(words))
    random.Random(seed).shuffle(spellings)
    a, b = int(0.8 * len(spellings)), int(0.9 * len(spellings))
    group = {w: 0 if i < a else 1 if i < b else 2 for i, w in enumerate(spellings)}
    parts = ([], [], [])
    for word in words:
        parts[group[word]].append(word)
    return parts


def context_events(word, width=2):
    """Yield one (history, target) per character, including the final boundary."""
    if not isinstance(width, int) or width < 1:
        raise ValueError("Use a positive integer context width")
    if not word or any(char not in alphabet[1:] for char in word):
        raise ValueError("Use a nonempty name with letters a-z.")
    padded = "." * width + word + "."
    for end in range(width, len(padded)):
        yield padded[end-width:end], padded[end]


def context_counts(words, width=2):
    rows = defaultdict(Counter)
    for word in words:
        for history, target in context_events(word, width):
            rows[history][target] += 1
    return dict(rows)


def trigram_probability(history, target, rows, shorter, strength):
    """Add strength units of bigram probability mass to a trigram row."""
    if strength <= 0:
        raise ValueError("Use a positive prior strength")
    row = rows.get(history, {})
    base = shorter[alphabet.index(history[-1])][alphabet.index(target)]
    return (row.get(target, 0) + strength * base) / (sum(row.values()) + strength)


def context_loss(words, probability):
    loss = 0.0
    total = 0
    for word in words:
        for h, char in context_events(word, 2):
            p = probability(h, char)
            if p == 0:
                return math.inf
            loss -= math.log(p)
            total += 1
    if not total:
        raise ValueError("No transitions to score")
    return loss / total


def softmax(scores):
    peak = max(scores)
    weights = [math.exp(x - peak) for x in scores]
    total = sum(weights)
    return [w / total for w in weights]


def train_step(weights, table, rate=10, strength=0):
    total = sum(map(sum, table))
    for scores, row in zip(weights, table):
        probs = softmax(scores)
        row_total = sum(row)
        for j, p in enumerate(probs):
            grad = (row_total * p - row[j]) / total
            grad += 2 * strength * scores[j] / size**2
            scores[j] -= rate * grad


def neural_nll(weights, observed):
    loss = total = 0
    for scores, row in zip(weights, observed):
        peak = max(scores)
        log_sum = peak + math.log(sum(math.exp(v - peak) for v in scores))
        loss += sum(n * (log_sum - v) for n, v in zip(row, scores))
        total += sum(row)
    return loss / total


if __name__ == "__main__":
    words = Path(__file__).with_name("names.txt").read_text(encoding="utf8").splitlines()
    training, validation, test = map(counts, split_names(words))
    weights = [[0.0] * size for _ in alphabet]
    for _ in range(100):
        train_step(weights, training)
    print("Count model (validation, alpha=1):", mean_nll(training, validation, 1))
    print("Neural model (validation):", neural_nll(weights, validation))
    print("Sample:", generate(list(map(softmax, weights)), random.Random(42)))
