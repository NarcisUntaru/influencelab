"""Statistici generale ale unei retele."""

import random

import networkx as nx

# Peste acest prag, distanta medie si diametrul se estimeaza prin esantionare.
EXACT_PATH_LIMIT = 1500
SAMPLE_SOURCES = 300


def _path_stats(H: nx.Graph, seed: int) -> tuple[float, int, bool]:
    """Distanta medie si diametrul unei componente conexe. Intoarce (apl, diam, aproximat)."""
    n = H.number_of_nodes()
    if n <= 1:
        return 0.0, 0, False
    if n <= EXACT_PATH_LIMIT:
        return nx.average_shortest_path_length(H), nx.diameter(H), False
    rng = random.Random(seed)
    sources = rng.sample(list(H.nodes()), SAMPLE_SOURCES)
    total, count, diam = 0, 0, 0
    for s in sources:
        lengths = nx.single_source_shortest_path_length(H, s)
        total += sum(lengths.values())
        count += len(lengths) - 1
        diam = max(diam, max(lengths.values()))
    return total / count, diam, True


def graph_stats(G: nx.Graph, seed: int = 0) -> dict:
    n = G.number_of_nodes()
    m = G.number_of_edges()
    components = list(nx.connected_components(G)) if n else []
    giant = max(components, key=len) if components else set()
    apl, diam, approx = _path_stats(G.subgraph(giant), seed)
    return {
        "n": n,
        "m": m,
        "density": nx.density(G) if n > 1 else 0.0,
        "avg_degree": 2 * m / n if n else 0.0,
        "avg_clustering": nx.average_clustering(G) if n else 0.0,
        "components": len(components),
        "giant_size": len(giant),
        "avg_path_length": apl,
        "diameter": diam,
        "paths_on_giant": len(components) > 1,
        "paths_approximate": approx,
    }
