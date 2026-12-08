"""Pozitii precalculate pentru desenarea grafului (reproductibile, cu seed)."""

import networkx as nx

KAMADA_KAWAI_LIMIT = 300
CANVAS = 1000.0


def compute_layout(G: nx.Graph, seed: int = 7) -> dict[str, tuple[float, float]]:
    if G.number_of_nodes() == 0:
        return {}
    if G.number_of_nodes() <= KAMADA_KAWAI_LIMIT and nx.is_connected(G):
        pos = nx.kamada_kawai_layout(G)
    else:
        pos = nx.spring_layout(G, seed=seed, iterations=100)
    xs = [p[0] for p in pos.values()]
    ys = [p[1] for p in pos.values()]
    span = max(max(xs) - min(xs), max(ys) - min(ys)) or 1.0
    return {
        str(v): (
            round((x - min(xs)) / span * CANVAS, 2),
            round((y - min(ys)) / span * CANVAS, 2),
        )
        for v, (x, y) in pos.items()
    }
