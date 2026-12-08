"""Cat de bine prezic indicatorii topologici raspandirea reala? (Tema A, Figura 3)

Pentru fiecare nod se estimeaza influenta SIR (sursa unica, gamma = 1, ca in Tema A) la trei
valori ale lui beta in jurul pragului epidemic, apoi se calculeaza corelatia Kendall tau-b
intre fiecare indicator si influenta simulata.
"""

import math
import random

import networkx as nx
from scipy.stats import kendalltau

from app.jobs import Report
from app.services.diffusion import epidemic_threshold, spread_from_single_node

FACTORS = (0.5, 1.0, 1.5)
BUDGET = 1_500_000  # n * runs * len(FACTORS)


class CorrelationError(ValueError):
    pass


def _tau(xs: list, ys: list) -> float | None:
    res = kendalltau(xs, ys)
    tau = float(res.statistic if hasattr(res, "statistic") else res[0])
    return None if math.isnan(tau) else tau


def kendall_correlation(
    G: nx.Graph,
    metrics: dict[str, dict],
    labels: dict[str, str],
    runs: int = 500,
    seed: int = 1,
    report: Report = lambda *_: None,
) -> dict:
    """`metrics`: cheie -> {nod: valoare}, deja orientate (valoare mare = mai influent)."""
    n = G.number_of_nodes()
    if n * runs * len(FACTORS) > BUDGET:
        raise CorrelationError(
            f"Prea multe simulari pentru {n} noduri; foloseste cel mult "
            f"{max(1, BUDGET // (n * len(FACTORS)))} rulari per nod."
        )
    beta_c = epidemic_threshold(G)
    if not beta_c:
        raise CorrelationError("Pragul epidemic nu se poate calcula pentru aceasta retea.")
    betas = [min(1.0, f * beta_c) for f in FACTORS]
    nodes = list(G)
    rng = random.Random(seed)
    spread: list[dict] = []
    total = len(betas) * n
    done = 0
    for b in betas:
        values = {}
        for v in nodes:
            values[v] = spread_from_single_node(G, v, b, runs, rng)
            done += 1
            if done % 5 == 0:
                report(done / total, f"Simulare SIR, beta = {b:.3f}")
        spread.append(values)

    rows = []
    for key, vals in metrics.items():
        xs = [vals.get(v) for v in nodes]
        if any(x is None for x in xs):
            continue
        rows.append(
            {
                "key": key,
                "label": labels.get(key, key),
                "tau": [_tau(xs, [sp[v] for v in nodes]) for sp in spread],
            }
        )
    return {
        "beta_c": beta_c,
        "factors": list(FACTORS),
        "betas": betas,
        "runs": runs,
        "seed": seed,
        "rows": rows,
        "spread": [{str(v): sp[v] for v in nodes} for sp in spread],
    }
