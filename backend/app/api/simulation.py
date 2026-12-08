from fastapi import APIRouter, HTTPException

from app.api.graphs import get_item
from app.models.schemas import ErrorOut, SimulateOut, SimulateRequest
from app.services.diffusion import SimulationError, simulate

router = APIRouter(prefix="/api/graphs", tags=["simulare"])


@router.post(
    "/{graph_id}/simulate",
    response_model=SimulateOut,
    responses={404: {"model": ErrorOut}, 400: {"model": ErrorOut}},
)
def post_simulate(graph_id: str, req: SimulateRequest) -> SimulateOut:
    """Simuleaza SIR sau IC: o rulare pentru animatie si media pe `runs` rulari Monte Carlo."""
    G = get_item(graph_id).graph
    try:
        result = simulate(
            G,
            req.model,
            req.seeds,
            beta=req.beta,
            gamma=req.gamma,
            p=req.p,
            runs=req.runs,
            max_steps=req.max_steps,
            seed=req.seed,
        )
    except SimulationError as exc:
        raise HTTPException(400, str(exc)) from exc
    return SimulateOut(**result)
