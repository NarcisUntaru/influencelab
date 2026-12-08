import networkx as nx
import numpy as np
import pytest

from app.datasets import load_dataset
from app.services.metrics import (
    METRICS,
    compute_metrics,
    extended_degree,
    leader_rank,
    spectral_radius,
)


@pytest.fixture(scope="module")
def karate():
    return load_dataset("karate")


@pytest.fixture(scope="module")
def karate_metrics(karate):
    m = compute_metrics(karate)
    return {k: dict(zip(m["node_ids"], vals, strict=True)) for k, vals in m["values"].items()}


def _leader_rank_reference(G, iterations=200):
    """Implementarea din experiment_tema_a.py (dictionare, numar fix de iteratii)."""
    D = nx.DiGraph()
    D.add_edges_from(G.edges())
    D.add_edges_from((b, a) for a, b in G.edges())
    for v in G:
        D.add_edge("g", v)
        D.add_edge(v, "g")
    s = dict.fromkeys(D, 1.0)
    s["g"] = 0.0
    for _ in range(iterations):
        s = {v: sum(s[u] / D.out_degree(u) for u in D.predecessors(v)) for v in D}
    return {v: s[v] + s["g"] / G.number_of_nodes() for v in G}


def test_all_metrics_present(karate_metrics):
    assert set(karate_metrics) == {d.key for d in METRICS}
    assert all(len(v) == 34 for v in karate_metrics.values())


def test_known_karate_degrees(karate_metrics):
    assert karate_metrics["degree"]["0"] == 16
    assert karate_metrics["degree"]["33"] == 17
    assert karate_metrics["kshell"]["0"] == 4
    assert max(karate_metrics["kshell"].values()) == 4


def test_extended_degree_is_degree_plus_neighbor_degrees():
    G = nx.star_graph(3)  # centrul 0 are 3 frunze de grad 1
    ext = extended_degree(G)
    assert ext[0] == 3 + 3
    assert ext[1] == 1 + 3


def test_leader_rank_matches_tema_a_reference(karate):
    ours = leader_rank(karate)
    ref = _leader_rank_reference(karate)
    for v in karate:
        assert ours[v] == pytest.approx(ref[v], rel=1e-6)


def test_leader_rank_conserves_total_score(karate):
    assert sum(leader_rank(karate).values()) == pytest.approx(karate.number_of_nodes())


def test_leader_rank_on_regular_graph_is_uniform():
    lr = leader_rank(nx.cycle_graph(10))
    assert np.allclose(list(lr.values()), 1.0)


def test_spectral_radius(karate):
    lam = max(abs(np.linalg.eigvals(nx.to_numpy_array(karate))))
    assert spectral_radius(karate) == pytest.approx(lam)
    assert spectral_radius(nx.complete_graph(5)) == pytest.approx(4.0)


def test_pagerank_and_betweenness_match_networkx(karate, karate_metrics):
    pr = nx.pagerank(karate, alpha=0.85)
    btw = nx.betweenness_centrality(karate)
    for v in karate:
        assert karate_metrics["pagerank"][v] == pytest.approx(pr[v])
        assert karate_metrics["betweenness"][v] == pytest.approx(btw[v])


def test_hubs_rank_first(karate_metrics):
    top2 = sorted(karate_metrics["betweenness"], key=karate_metrics["betweenness"].get)[-2:]
    assert set(top2) == {"0", "33"}


def test_disconnected_graph_and_nan_cleanup():
    G = nx.Graph([("a", "b"), ("b", "c"), ("x", "y")])
    m = compute_metrics(G)
    assert set(m["node_ids"]) == {"a", "b", "c", "x", "y"}
    for vals in m["values"].values():
        assert all(v is None or np.isfinite(v) for v in vals)


def test_weights_are_ignored():
    G = nx.Graph()
    G.add_edge("a", "b", weight=10)
    G.add_edge("b", "c", weight=1)
    m = compute_metrics(G)
    pr = dict(zip(m["node_ids"], m["values"]["pagerank"], strict=True))
    assert pr["a"] == pytest.approx(pr["c"])
