from fastapi import APIRouter, HTTPException

from app.api.graphs import get_item
from app.models.schemas import CommunitiesOut, CommunityRequest, ErrorOut, MetricInfo, MetricsOut
from app.services.communities import CommunityError, analyze
from app.services.metrics import METRICS, compute_metrics

router = APIRouter(prefix="/api/graphs", tags=["analiza"])


@router.get("/{graph_id}/metrics", response_model=MetricsOut, responses={404: {"model": ErrorOut}})
def get_metrics(graph_id: str) -> MetricsOut:
    """Indicatorii de influenta pentru toate nodurile (calculati o singura data, apoi din cache)."""
    item = get_item(graph_id)
    if "metrics" not in item.cache:
        item.cache["metrics"] = compute_metrics(item.graph)
    m = item.cache["metrics"]
    return MetricsOut(
        node_ids=m["node_ids"],
        definitions=[MetricInfo(**d.__dict__) for d in METRICS],
        values=m["values"],
        approximate=m["approximate"],
    )


@router.post(
    "/{graph_id}/communities",
    response_model=CommunitiesOut,
    responses={404: {"model": ErrorOut}, 400: {"model": ErrorOut}},
)
def post_communities(graph_id: str, req: CommunityRequest) -> CommunitiesOut:
    """Detecteaza comunitatile; intoarce partitia, modularitatea Q, Vc si nodurile-punte."""
    item = get_item(graph_id)
    key = ("communities", req.algorithm, req.seed, req.resolution)
    if key not in item.cache:
        try:
            item.cache[key] = analyze(item.graph, req.algorithm, req.seed, req.resolution)
        except CommunityError as exc:
            raise HTTPException(400, str(exc)) from exc
    return CommunitiesOut(**item.cache[key])
