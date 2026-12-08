from fastapi import APIRouter, File, HTTPException, UploadFile

from app.datasets import DATASETS, load_dataset
from app.models.schemas import (
    CreateGraphRequest,
    EdgeOut,
    ErrorOut,
    GraphData,
    GraphStats,
    GraphSummary,
    NodeOut,
)
from app.services.csv_import import MAX_BYTES, CsvImportError, parse_edge_list
from app.services.layout import compute_layout
from app.services.stats import graph_stats
from app.store import StoredGraph, store

router = APIRouter(prefix="/api/graphs", tags=["retele"])


def _summary(item: StoredGraph, warnings: list[str] | None = None) -> GraphSummary:
    if "stats" not in item.cache:
        item.cache["stats"] = graph_stats(item.graph)
    return GraphSummary(
        graph_id=item.id,
        name=item.name,
        source=item.source,
        stats=GraphStats(**item.cache["stats"]),
        warnings=warnings or [],
    )


def get_item(graph_id: str) -> StoredGraph:
    item = store.get(graph_id)
    if item is None:
        raise HTTPException(404, "Reteaua nu exista sau a expirat. Incarca-o din nou.")
    return item


@router.post("", response_model=GraphSummary, responses={404: {"model": ErrorOut}})
def create_from_dataset(req: CreateGraphRequest) -> GraphSummary:
    """Incarca unul dintre seturile incluse."""
    if req.dataset not in DATASETS:
        raise HTTPException(404, f"Setul de date '{req.dataset}' nu exista.")
    G = load_dataset(req.dataset)
    item = store.add(G, DATASETS[req.dataset].name, f"dataset:{req.dataset}")
    return _summary(item)


@router.post("/upload", response_model=GraphSummary, responses={400: {"model": ErrorOut}})
async def create_from_csv(file: UploadFile = File(...)) -> GraphSummary:
    """Incarca o retea dintr-un CSV cu lista de muchii (source,target[,weight])."""
    raw = await file.read(MAX_BYTES + 1)
    try:
        G = parse_edge_list(raw)
    except CsvImportError as exc:
        raise HTTPException(400, str(exc)) from exc
    item = store.add(G, file.filename or "retea.csv", "upload")
    summary = _summary(item)
    summary.warnings = upload_warnings(G, summary.stats)
    return summary


def upload_warnings(G, stats: GraphStats) -> list[str]:
    """Avertismente pentru utilizator despre cum a fost interpretat fisierul."""
    out = []
    loops = G.graph.get("self_loops_removed", 0)
    if loops:
        what = "o bucla (self-loop)" if loops == 1 else f"{loops} bucle (self-loops)"
        out.append(f"A fost ignorata {what}." if loops == 1 else f"Au fost ignorate {what}.")
    dups = G.graph.get("duplicates_merged", 0)
    if dups:
        out.append(
            "O muchie repetata a fost unita (reteaua este neorientata)."
            if dups == 1
            else f"{dups} muchii repetate au fost unite (reteaua este neorientata)."
        )
    if G.graph.get("weighted"):
        out.append(
            "Ponderile au fost citite, dar indicatorii si simularile folosesc graful neponderat."
        )
    if stats.components > 1:
        out.append(
            f"Reteaua are {stats.components} componente conexe; distanta medie si diametrul "
            f"sunt calculate pe componenta gigant ({stats.giant_size} noduri)."
        )
    return out


@router.get("/{graph_id}", response_model=GraphData, responses={404: {"model": ErrorOut}})
def get_graph(graph_id: str) -> GraphData:
    """Nodurile (cu pozitii precalculate) si muchiile retelei."""
    item = get_item(graph_id)
    if "layout" not in item.cache:
        item.cache["layout"] = compute_layout(item.graph)
    pos = item.cache["layout"]
    G = item.graph
    nodes = [
        NodeOut(id=str(v), label=str(v), x=pos[str(v)][0], y=pos[str(v)][1], attrs=dict(data))
        for v, data in G.nodes(data=True)
    ]
    edges = [
        EdgeOut(source=str(u), target=str(v), weight=float(d.get("weight", 1.0)))
        for u, v, d in G.edges(data=True)
    ]
    return GraphData(graph_id=item.id, name=item.name, nodes=nodes, edges=edges)


@router.get("/{graph_id}/stats", response_model=GraphSummary, responses={404: {"model": ErrorOut}})
def get_stats(graph_id: str) -> GraphSummary:
    return _summary(get_item(graph_id))
