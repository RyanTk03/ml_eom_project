FROM python:3.11-slim AS base
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY src ./src
COPY params.yaml .
RUN useradd -m app && chown -R app:app /app
USER app
RUN python -m src.ingest && python -m src.prepare && python -m src.train && python -m src.evaluate

FROM base AS tracking
USER root
COPY requirements-tracking.txt .
RUN pip install --no-cache-dir -r requirements-tracking.txt
USER app
CMD ["python","-m","src.tracking"]

FROM base AS serve
CMD ["python","-m","uvicorn","src.serve:app","--host","0.0.0.0","--port","8000"]
