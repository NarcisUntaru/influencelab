"""Schemele Pydantic pentru cererile si raspunsurile API-ului."""

from typing import Literal

from pydantic import BaseModel, Field


class DatasetInfo(BaseModel):
    id: str
    name: str
    description: str


class CreateGraphRequest(BaseModel):
    dataset: str = Field(..., description="ID-ul unui set inclus, de ex. 'karate'")


class GraphStats(BaseModel):
    n: int
    m: int
    density: float
    avg_degree: float
    avg_clustering: float
    components: int
    giant_size: int
    avg_path_length: float
    diameter: int
    paths_on_giant: bool = Field(
        description="True daca distanta medie si diametrul sunt calculate pe componenta gigant"
    )
    paths_approximate: bool = Field(description="True daca s-au estimat prin esantionare")


class GraphSummary(BaseModel):
    graph_id: str
    name: str
    source: str
    stats: GraphStats
    warnings: list[str] = []


class NodeOut(BaseModel):
    id: str
    label: str
    x: float
    y: float
    attrs: dict[str, str | int | float | bool | None] = {}


class EdgeOut(BaseModel):
    source: str
    target: str
    weight: float = 1.0


class GraphData(BaseModel):
    graph_id: str
    name: str
    nodes: list[NodeOut]
    edges: list[EdgeOut]


class ErrorOut(BaseModel):
    detail: str


class MetricInfo(BaseModel):
    key: str
    label: str
    description: str
    higher_is_more_influential: bool


class MetricsOut(BaseModel):
    node_ids: list[str]
    definitions: list[MetricInfo]
    values: dict[str, list[float | None]]
    approximate: list[str] = Field(description="Indicatorii calculati aproximativ (esantionare)")


class CommunityRequest(BaseModel):
    algorithm: Literal["louvain", "label_propagation", "girvan_newman"] = "louvain"
    seed: int = Field(3, ge=0, le=2**31 - 1)
    resolution: float = Field(1.0, gt=0, le=10)


class CommunitiesOut(BaseModel):
    algorithm: str
    seed: int
    resolution: float
    modularity: float
    communities: list[list[str]]
    membership: dict[str, int]
    vc: dict[str, int]
    bridges: list[str]
