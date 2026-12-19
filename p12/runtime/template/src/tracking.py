"""Explicit upload of existing local evaluation metadata, no model binary."""
import hashlib
import json
import os
from pathlib import Path

def log_run():
    import mlflow
    from src.pipeline import params, DATA, REPORT
    cfg = params()
    mlflow.set_tracking_uri(os.environ["MLFLOW_TRACKING_URI"])
    mlflow.set_experiment(cfg["project"])
    with mlflow.start_run(run_name=cfg["project"]):
        mlflow.log_params({**cfg, "dataset_sha256": hashlib.sha256(DATA.read_bytes()).hexdigest()})
        mlflow.set_tag("commit", os.environ.get("GITHUB_SHA", "local-demo"))
        mlflow.log_metrics(json.loads(REPORT.read_text(encoding="utf-8")))
        mlflow.log_artifact(str(REPORT))

if __name__ == "__main__":
    log_run()
