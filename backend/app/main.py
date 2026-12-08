"""Punctul de intrare al API-ului InfluenceLab."""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import analysis, datasets, experiments, graphs, simulation

app = FastAPI(
    title="InfluenceLab API",
    description="Analiza comunitatilor si a influentei in retele sociale.",
    version="0.1.0",
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/openapi.json",
)

origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in origins if o.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(datasets.router)
app.include_router(graphs.router)
app.include_router(analysis.router)
app.include_router(simulation.router)
app.include_router(experiments.router)


@app.get("/api/health", tags=["sistem"])
def health() -> dict:
    return {"status": "ok"}
