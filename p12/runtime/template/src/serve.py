from contextlib import asynccontextmanager
from time import perf_counter
import math

import joblib
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from prometheus_client import CollectorRegistry, Counter, Histogram, CONTENT_TYPE_LATEST, generate_latest
from starlette.responses import Response

from src.pipeline import MODEL, params

def create_app():
    project = params()["project"]
    registry = CollectorRegistry()
    counts = Counter("p12_predictions_total", "Completed requests", ["project","outcome"], registry=registry)
    latency = Histogram("p12_inference_seconds", "Model compute latency", ["project"], registry=registry)
    @asynccontextmanager
    async def lifespan(app):
        app.state.model = joblib.load(MODEL)
        yield
    api = FastAPI(lifespan=lifespan)

    class Features(BaseModel):
        features: list[float]

    @api.get("/health")
    def health():
        return {"project": project, "status": "ready"}

    @api.get("/metrics")
    def metrics():
        return Response(generate_latest(registry), headers={"Content-Type": CONTENT_TYPE_LATEST})

    @api.post("/predict")
    def predict(request: Features):
        model = api.state.model
        if len(request.features) != model.n_features_in_ or not all(map(math.isfinite, request.features)):
            counts.labels(project,"invalid").inc()
            raise HTTPException(422, "Invalid feature count or nonfinite feature")
        start = perf_counter()
        result = int(model.predict([request.features])[0])
        latency.labels(project).observe(perf_counter()-start)
        counts.labels(project,"ok").inc()
        return {"project": project,"prediction": result}
    return api

app = create_app()
