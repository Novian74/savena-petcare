"""Export the team's trusted scikit-learn 1.7.2 model for the Vercel runtime."""
import gzip
import hashlib
import json
from pathlib import Path

import joblib

root = Path(__file__).resolve().parents[1]
source = root / 'savena_ai/intent_pipeline.joblib'
if hashlib.sha256(source.read_bytes()).hexdigest() != '391cafcadc87de35e5e26ae49b93c6b9e644649d8d52292951e1cfba135da2fc':
    raise ValueError("Unexpected model. Review the new artifact before exporting.")

pipeline = joblib.load(source)
vectors, classifier = pipeline.steps[0][1], pipeline.steps[1][1]
model = {"classes": pipeline.classes_.tolist(), "vectors": [], "folds": []}
for _, vector in vectors.transformer_list:
    model["vectors"].append([vector.get_feature_names_out().tolist(), vector.idf_.tolist()])
for fold in classifier.calibrated_classifiers_:
    model["folds"].append([
        [row.tolist(), float(intercept), float(cal.a_), float(cal.b_)]
        for row, intercept, cal in zip(fold.estimator.coef_, fold.estimator.intercept_, fold.calibrators)
    ])

payload = json.dumps(model, separators=(',', ':')).encode()
source.with_suffix('.json.gz').write_bytes(gzip.compress(payload, compresslevel=6, mtime=0))
