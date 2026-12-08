"""Experimente: maximizarea influentei, atac/robustete si corelatia Kendall."""

from fastapi import APIRouter, HTTPException

from app.api.analysis import ensure_communities, ensure_metrics
from app.api.graphs import get_item
from app.jobs import Job, jobs
from app.models.schemas import (
    AttackOut,
    AttackRequest,
    CorrelationRequest,
    ErrorOut,
    JobOut,
    JobStarted,
    MaximizeRequest,
)
from app.services.correlation import BUDGET as CORR_BUDGET
from app.services.correlation import FACTORS, kendall_correlation
from app.services.maximization import EVAL_BUDGET, GREEDY_BUDGET, maximize
from app.services.metrics import METRICS
from app.services.robustness import RobustnessError, attack

router = APIRouter(tags=["experimente"])

ATTACK_LABELS = {
    **{d.key: d.label for d in METRICS},
    "degree_adaptive": "Grad (recalculat)",
    "random": "Aleator",
}


def _job_out(job: Job) -> JobOut:
    return JobOut(
        id=job.id,
        kind=job.kind,
        status=job.status,
        progress=job.progress,
        message=job.message,
        error=job.error,
        result=job.result if job.status == "done" else None,
    )


@router.post(
    "/api/graphs/{graph_id}/maximize",
    response_model=JobStarted,
    responses={404: {"model": ErrorOut}, 400: {"model": ErrorOut}},
)
def post_maximize(graph_id: str, req: MaximizeRequest) -> JobStarted:
    """Porneste un job care compara metodele de alegere a k seminte (curbele sigma(k))."""
    G = get_item(graph_id).graph
    n = G.number_of_nodes()
    # validari rapide, ca utilizatorul sa primeasca eroarea imediat, nu din job
    if req.k > n:
        raise HTTPException(400, f"k nu poate depasi numarul de noduri ({n}).")
    if "greedy" in req.methods and n * req.runs > GREEDY_BUDGET:
        raise HTTPException(
            400,
            f"Greedy e prea costisitor pentru {n} noduri cu {req.runs} rulari; "
            f"foloseste cel mult {max(1, GREEDY_BUDGET // n)} rulari.",
        )
    if req.k * len(req.methods) * req.eval_runs > EVAL_BUDGET:
        raise HTTPException(400, "Prea multe rulari de evaluare pentru acest k; micsoreaza-le.")
    methods = list(dict.fromkeys(req.methods))
    job = jobs.submit(
        "maximize",
        lambda report: maximize(
            G,
            req.k,
            req.p,
            methods,
            runs=req.runs,
            eval_runs=req.eval_runs,
            seed=req.seed,
            report=report,
        ),
    )
    return JobStarted(job_id=job.id)


@router.post(
    "/api/graphs/{graph_id}/attack",
    response_model=AttackOut,
    responses={404: {"model": ErrorOut}, 400: {"model": ErrorOut}},
)
def post_attack(graph_id: str, req: AttackRequest) -> AttackOut:
    """Elimina succesiv nodurile dupa fiecare strategie; intoarce fractia din componenta gigant."""
    item = get_item(graph_id)
    m = ensure_metrics(item)
    ids = m["node_ids"]
    by_id = {str(v): v for v in item.graph}
    values = {
        k: {by_id[i]: x for i, x in zip(ids, col, strict=True)} for k, col in m["values"].items()
    }
    higher = {d.key: d.higher_is_more_influential for d in METRICS}
    try:
        res = attack(
            item.graph,
            list(dict.fromkeys(req.strategies)),
            values,
            higher,
            req.steps,
            req.random_runs,
            req.seed,
        )
    except RobustnessError as exc:
        raise HTTPException(400, str(exc)) from exc
    for s in res["strategies"]:
        s["label"] = ATTACK_LABELS.get(s["key"], s["key"])
    return AttackOut(**res)


@router.post(
    "/api/graphs/{graph_id}/correlation",
    response_model=JobStarted,
    responses={404: {"model": ErrorOut}, 400: {"model": ErrorOut}},
)
def post_correlation(graph_id: str, req: CorrelationRequest) -> JobStarted:
    """Porneste un job: corelatia Kendall tau dintre indicatori si influenta SIR simulata."""
    item = get_item(graph_id)
    G = item.graph
    n = G.number_of_nodes()
    if n * req.runs * len(FACTORS) > CORR_BUDGET:
        raise HTTPException(
            400,
            f"Prea multe simulari pentru {n} noduri; foloseste cel mult "
            f"{max(1, CORR_BUDGET // (n * len(FACTORS)))} rulari per nod.",
        )
    m = ensure_metrics(item)
    comm = ensure_communities(item, req.community_seed)
    by_id = {str(v): v for v in G}
    metrics: dict[str, dict] = {}
    labels: dict[str, str] = {}
    for d in METRICS:
        col = m["values"][d.key]
        sign = 1 if d.higher_is_more_influential else -1
        metrics[d.key] = {
            by_id[i]: (sign * x if x is not None else None)
            for i, x in zip(m["node_ids"], col, strict=True)
        }
        labels[d.key] = d.label if sign == 1 else "Gauri structurale (-constrangere)"
    metrics["vc"] = {by_id[i]: k for i, k in comm["vc"].items()}
    labels["vc"] = "Vc"
    job = jobs.submit(
        "correlation",
        lambda report: kendall_correlation(G, metrics, labels, req.runs, req.seed, report),
    )
    return JobStarted(job_id=job.id)


@router.get("/api/jobs/{job_id}", response_model=JobOut, responses={404: {"model": ErrorOut}})
def get_job(job_id: str) -> JobOut:
    job = jobs.get(job_id)
    if job is None:
        raise HTTPException(404, "Jobul nu exista.")
    return _job_out(job)


@router.delete("/api/jobs/{job_id}", response_model=JobOut, responses={404: {"model": ErrorOut}})
def cancel_job(job_id: str) -> JobOut:
    job = jobs.cancel(job_id)
    if job is None:
        raise HTTPException(404, "Jobul nu exista.")
    return _job_out(job)
