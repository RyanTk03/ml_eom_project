import json
from fastapi.testclient import TestClient
from src.pipeline import REPORT, params
from src.serve import app

def test_serving_and_metrics():
    cfg = params()
    width = {"breast_cancer":30, "digits_even":64}[cfg["dataset"]]
    with TestClient(app) as client:
        assert client.get("/health").json()["project"] == cfg["project"]
        assert client.post("/predict", json={"features":[0.0]*width}).json()["prediction"] in (0,1)
        assert client.post("/predict", json={"features":[0.0]}).status_code == 422
        assert 'outcome="ok"' in client.get("/metrics").text
    metrics=json.loads(REPORT.read_text())
    assert 0 <= metrics["f1"] <= 1
