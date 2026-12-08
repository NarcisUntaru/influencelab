"""Indicatorii de influenta ai nodurilor (Tema A, sectiunea despre masurarea influentei).

Toti indicatorii se calculeaza pe graful neponderat, ca in Tema A.
Vc (numarul de comunitati din vecinatate) depinde de partitie si se calculeaza in
`communities.py`.
"""

import math
from dataclasses import dataclass

import networkx as nx
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as spla

# Peste acest numar de noduri, intermedierea se aproximeaza cu `BETWEENNESS_SAMPLES` surse.
BETWEENNESS_EXACT_LIMIT = 1000
BETWEENNESS_SAMPLES = 500
KATZ_FACTOR = 0.8  # alpha = 0.8 / lambda_max
PAGERANK_ALPHA = 0.85


@dataclass(frozen=True)
class MetricDef:
    key: str
    label: str
    description: str
    higher_is_more_influential: bool = True


METRICS: list[MetricDef] = [
    MetricDef("degree", "Grad", "Numarul de vecini ai nodului."),
    MetricDef("extended_degree", "Grad extins", "Gradul nodului plus suma gradelor vecinilor."),
    MetricDef(
        "clustering",
        "Coef. clustering",
        "Fractia perechilor de vecini care sunt si ei conectati.",
    ),
    MetricDef(
        "betweenness",
        "Intermediere",
        "Fractia drumurilor minime dintre alte noduri care trec prin nod.",
    ),
    MetricDef("closeness", "Apropiere", "Inversul distantei medii pana la celelalte noduri."),
    MetricDef(
        "eigenvector",
        "Vector propriu",
        "Un nod e important daca are vecini importanti (vectorul propriu principal).",
    ),
    MetricDef(
        "katz", "Katz", "Numara drumurile de orice lungime, atenuate cu alpha = 0.8/lambda_max."
    ),
    MetricDef("kshell", "k-shell", "Indicele nucleului k din care face parte nodul (k-core)."),
    MetricDef(
        "pagerank", "PageRank", "Probabilitatea stationara a unui mers aleator, alpha = 0.85."
    ),
    MetricDef(
        "leaderrank",
        "LeaderRank",
        "Mers aleator cu un nod 'ground' legat de toate nodurile, fara parametru.",
    ),
    MetricDef(
        "constraint",
        "Constrangere Burt",
        "Cat de redundante sunt legaturile nodului; valoare mica = gauri structurale.",
        higher_is_more_influential=False,
    ),
]


def extended_degree(G: nx.Graph) -> dict:
    deg = dict(G.degree())
    return {v: deg[v] + sum(deg[u] for u in G[v]) for v in G}


def leader_rank(G: nx.Graph, tol: float = 1e-12, max_iter: int = 10_000) -> dict:
    """LeaderRank (Lu et al., 2011).

    Se adauga un nod "ground" legat bidirectional de toate nodurile. Scorurile pornesc de la 1
    (ground de la 0) si se propaga ca intr-un mers aleator pana la convergenta; la final scorul
    ground-ului se imparte in parti egale intre noduri.
    """
    nodes = list(G)
    n = len(nodes)
    if n == 0:
        return {}
    A = nx.to_scipy_sparse_array(G, nodelist=nodes, weight=None, format="csr")
    ones = sp.csr_array(np.ones((n, 1)))
    # matricea de adiacenta extinsa cu ground pe pozitia n
    M = sp.block_array([[A, ones], [ones.T, None]], format="csr").astype(float)
    out_deg = np.asarray(M.sum(axis=1)).ravel()
    P = sp.diags_array(1.0 / out_deg) @ M  # P[u, v] = 1/out(u) pentru u -> v
    PT = P.T.tocsr()
    s = np.ones(n + 1)
    s[n] = 0.0
    for _ in range(max_iter):
        nxt = PT @ s
        if np.abs(nxt - s).max() < tol:
            s = nxt
            break
        s = nxt
    return {v: float(s[i] + s[n] / n) for i, v in enumerate(nodes)}


def spectral_radius(G: nx.Graph) -> float:
    if G.number_of_edges() == 0:
        return 0.0
    A = nx.to_scipy_sparse_array(G, weight=None, dtype=float)
    if G.number_of_nodes() <= 400:
        return float(np.max(np.abs(np.linalg.eigvalsh(A.toarray()))))
    return float(spla.eigsh(A, k=1, which="LA", return_eigenvectors=False)[0])


def _eigenvector(G: nx.Graph) -> dict:
    try:
        return nx.eigenvector_centrality(G, max_iter=2000, tol=1e-9)
    except nx.PowerIterationFailedConvergence:
        return nx.eigenvector_centrality_numpy(G)


def _katz(G: nx.Graph, lam: float) -> dict:
    if lam == 0:
        return dict.fromkeys(G, 1 / math.sqrt(max(G.number_of_nodes(), 1)))
    return nx.katz_centrality(G, alpha=KATZ_FACTOR / lam, max_iter=10_000, tol=1e-9)


def _betweenness(G: nx.Graph, seed: int) -> tuple[dict, bool]:
    n = G.number_of_nodes()
    if n <= BETWEENNESS_EXACT_LIMIT:
        return nx.betweenness_centrality(G), False
    return nx.betweenness_centrality(G, k=BETWEENNESS_SAMPLES, seed=seed), True


def _clean(x: float) -> float | None:
    x = float(x)
    return None if math.isnan(x) or math.isinf(x) else x


def compute_metrics(G: nx.Graph, seed: int = 0) -> dict:
    """Toti indicatorii, in forma de coloane: {node_ids, values: {cheie: [..]}, approximate}."""
    G = nx.Graph(G)  # copie neponderata
    for _, _, d in G.edges(data=True):
        d.clear()
    btw, btw_approx = _betweenness(G, seed)
    raw = {
        "degree": dict(G.degree()),
        "extended_degree": extended_degree(G),
        "clustering": nx.clustering(G),
        "betweenness": btw,
        "closeness": nx.closeness_centrality(G),
        "eigenvector": _eigenvector(G),
        "katz": _katz(G, spectral_radius(G)),
        "kshell": nx.core_number(G),
        "pagerank": nx.pagerank(G, alpha=PAGERANK_ALPHA),
        "leaderrank": leader_rank(G),
        "constraint": nx.constraint(G),
    }
    nodes = list(G)
    return {
        "node_ids": [str(v) for v in nodes],
        "values": {k: [_clean(vals[v]) for v in nodes] for k, vals in raw.items()},
        "approximate": ["betweenness"] if btw_approx else [],
    }
