"""Pozitii precalculate pentru desenarea grafului (reproductibile, cu seed).

Fiecare componenta conexa se aseaza separat, iar componentele se impacheteaza pe randuri,
de la cea mai mare la cea mai mica (altfel algoritmii de forta le imprastie in colturi).
"""

import math

import networkx as nx

KAMADA_KAWAI_LIMIT = 300
SPECTRAL_INIT_LIMIT = 1500
# Fruchterman-Reingold costa ~n^2 per iteratie; limitam iteratiile pentru retele mari.
ITERATION_BUDGET = 2.5e8
CANVAS = 1000.0
GAP = 0.15  # spatiul dintre componente, relativ la latura unei componente de marime 1


def _iterations(n: int) -> int:
    return int(min(100, max(10, ITERATION_BUDGET / max(n, 1) ** 2)))


def _component_layout(H: nx.Graph, seed: int) -> dict:
    """Pozitiile unei componente conexe, normalizate in patratul [0, 1]."""
    n = H.number_of_nodes()
    if n == 1:
        return {next(iter(H)): (0.5, 0.5)}
    if n == 2:
        a, b = list(H)
        return {a: (0.0, 0.5), b: (1.0, 0.5)}
    if n <= KAMADA_KAWAI_LIMIT:
        pos = nx.kamada_kawai_layout(H)
    else:
        init = nx.spectral_layout(H) if n > SPECTRAL_INIT_LIMIT else None
        pos = nx.spring_layout(H, pos=init, seed=seed, iterations=_iterations(n))
    xs = [p[0] for p in pos.values()]
    ys = [p[1] for p in pos.values()]
    span = max(max(xs) - min(xs), max(ys) - min(ys)) or 1.0
    return {v: ((x - min(xs)) / span, (y - min(ys)) / span) for v, (x, y) in pos.items()}


def compute_layout(G: nx.Graph, seed: int = 7) -> dict[str, tuple[float, float]]:
    if G.number_of_nodes() == 0:
        return {}
    order = {v: i for i, v in enumerate(G)}
    comps = sorted(
        (sorted(c, key=order.__getitem__) for c in nx.connected_components(G)),
        key=lambda c: (-len(c), order[c[0]]),
    )
    # latura fiecarei componente ~ radacina din marimea ei; impachetare pe randuri
    sides = [math.sqrt(len(c)) for c in comps]
    row_width = max(sides[0], math.sqrt(sum(s * s for s in sides)) * 1.2)
    placed: dict = {}
    x = y = row_h = 0.0
    for comp, side in zip(comps, sides, strict=True):
        if x > 0 and x + side > row_width:
            x, y, row_h = 0.0, y + row_h + GAP * sides[0], 0.0
        local = _component_layout(G.subgraph(comp), seed)
        for v, (lx, ly) in local.items():
            placed[v] = (x + lx * side, y + ly * side)
        x += side + GAP * max(1.0, side)
        row_h = max(row_h, side)

    xs = [p[0] for p in placed.values()]
    ys = [p[1] for p in placed.values()]
    span = float(max(max(xs) - min(xs), max(ys) - min(ys))) or 1.0
    return {
        str(v): (
            round(float(px - min(xs)) / span * CANVAS, 2),
            round(float(py - min(ys)) / span * CANVAS, 2),
        )
        for v, (px, py) in placed.items()
    }
