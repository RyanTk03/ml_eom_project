import hashlib
import json
import os
from pathlib import Path
from time import perf_counter

import joblib
import numpy as np
import yaml
from sklearn.datasets import load_breast_cancer, load_digits
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

DATA = Path("data/raw.npz")
SPLIT = Path("data/split.npz")
MODEL = Path("models/model.joblib")
REPORT = Path("reports/metrics.json")

def params():
    return yaml.safe_load(Path("params.yaml").read_text(encoding="utf-8"))

def ingest():
    cfg = params()
    if cfg["dataset"] == "breast_cancer":
        x, y = load_breast_cancer(return_X_y=True)
    elif cfg["dataset"] == "digits_even":
        x, digits = load_digits(return_X_y=True)
        y = (digits % 2 == 0).astype(int)
    else:
        raise ValueError("Unknown bundled dataset")
    DATA.parent.mkdir(exist_ok=True)
    np.savez_compressed(DATA, x=x, y=y)

def prepare():
    cfg = params()
    with np.load(DATA, allow_pickle=False) as f:
        a,b,c,d = train_test_split(f["x"], f["y"], stratify=f["y"],
                                  test_size=cfg["test_size"], random_state=cfg["seed"])
    np.savez_compressed(SPLIT, x_train=a, x_test=b, y_train=c, y_test=d)

def train():
    with np.load(SPLIT, allow_pickle=False) as f:
        model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000, random_state=params()["seed"]))
        model.fit(f["x_train"], f["y_train"])
    MODEL.parent.mkdir(exist_ok=True)
    joblib.dump(model, MODEL)

def evaluate():
    with np.load(SPLIT, allow_pickle=False) as f:
        x, y = f["x_test"], f["y_test"]
    model = joblib.load(MODEL)  # local artifact created by train(); never accept arbitrary uploads
    pred = model.predict(x)
    duration = []
    for row in x:
        start = perf_counter()
        model.predict(row.reshape(1, -1))
        duration.append((perf_counter() - start) * 1000)
    metrics = dict(accuracy=float(accuracy_score(y,pred)), f1=float(f1_score(y,pred)),
                   roc_auc=float(roc_auc_score(y,model.predict_proba(x)[:,1])),
                   latency_p95_ms=float(np.percentile(duration,95)))
    REPORT.parent.mkdir(exist_ok=True)
    REPORT.write_text(json.dumps(metrics,indent=2)+"\n", encoding="utf-8")
    if os.environ.get("MLFLOW_TRACKING_URI"):
        from src.tracking import log_run
        log_run()
