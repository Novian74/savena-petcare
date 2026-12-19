"""Inference for the team's three-fold sigmoid-calibrated LinearSVC."""
import gzip
import json
import math

from savena_ai.services.tfidf import characters, tfidf, words


class IntentService:
    def __init__(self, model_path):
        with gzip.open(model_path, "rt", encoding="utf8") as f:
            self.model = json.load(f)
        self.features = []
        offset = 0
        for analyzer, (vocab, idfs) in zip((words, characters), self.model.pop("vectors")):
            self.features.append((analyzer, dict(zip(vocab, idfs)),
                                  {t: offset + i for i, t in enumerate(vocab)}))
            offset += len(vocab)

    def probabilities(self, text):
        vector = {}
        for analyzer, idfs, indices in self.features:
            for t, value in tfidf(analyzer(text.lower()), idfs).items():
                vector[indices[t]] = value

        scores = [0.0] * len(self.model["classes"])
        for fold in self.model["folds"]:
            probs = []
            for coef, bias, a, b in fold:
                decision = bias + sum(coef[i] * v for i, v in vector.items())
                probs.append(1 / (1 + math.exp(a * decision + b)))
            total = sum(probs)
            for i, prob in enumerate(probs):
                scores[i] += prob / total
        return [s / len(self.model["folds"]) for s in scores]

    def predict(self, text):
        scores = self.probabilities(text)
        best = scores.index(max(scores))
        return {"intent": self.model["classes"][best], "confidence": scores[best]}
