"""Sublinear TF and L2 normalization matching the two trained vectorizers."""
import math
import re
from collections import Counter


def words(text):
    tokens = re.findall(r"\b\w\w+\b", text)
    yield from tokens
    yield from (a + " " + b for a, b in zip(tokens, tokens[1:]))


def characters(text):
    for token in text.split():
        padded = " " + token + " "
        for size in range(3, 6):
            for start in range(len(padded) - size + 1):
                yield padded[start:start + size]
            if size >= len(padded):
                break


def tfidf(tokens, idfs):
    vector = {term: (1 + math.log(n)) * idfs[term]
              for term, n in Counter(tokens).items() if term in idfs}
    length = math.sqrt(sum(v * v for v in vector.values())) or 1
    return {k: v / length for k, v in vector.items()}
