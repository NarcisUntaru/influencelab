"""Schemele Pydantic pentru cererile si raspunsurile API-ului."""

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
