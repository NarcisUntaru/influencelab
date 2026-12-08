import networkx as nx
import pytest

from app.datasets import load_dataset
from app.services.stats import graph_stats


def test_karate_stats_match_tema_a():
    s = graph_stats(load_dataset("karate"))
    assert s["n"] == 34
    assert s["m"] == 78
    assert s["density"] == pytest.approx(0.139, abs=1e-3)
    assert s["avg_degree"] == pytest.approx(4.59, abs=1e-2)
    assert s["avg_clustering"] == pytest.approx(0.571, abs=1e-3)
    assert s["avg_path_length"] == pytest.approx(2.408, abs=1e-3)
    assert s["diameter"] == 5
    assert s["components"] == 1
    assert not s["paths_on_giant"]


def test_disconnected_graph_uses_giant_component():
    G = nx.path_graph(4)
    G.add_edge(10, 11)
    s = graph_stats(G)
    assert s["components"] == 2
    assert s["giant_size"] == 4
    assert s["diameter"] == 3
    assert s["paths_on_giant"]


def test_empty_graph_does_not_crash():
    s = graph_stats(nx.Graph())
    assert s["n"] == 0 and s["components"] == 0


def test_karate_nodes_are_strings_and_keep_club():
    G = load_dataset("karate")
    assert all(isinstance(v, str) for v in G)
    assert G.nodes["0"]["club"] == "Mr. Hi"
    assert G.nodes["33"]["club"] == "Officer"


def test_layout_for_large_graph_is_fast_and_normalized():
    import time

    from app.services.layout import _iterations, compute_layout

    assert _iterations(100) == 100 and _iterations(5000) == 10
    G = nx.relabel_nodes(nx.barabasi_albert_graph(1600, 2, seed=1), str)
    start = time.time()
    pos = compute_layout(G)
    assert time.time() - start < 20
    xs = [p[0] for p in pos.values()]
    assert len(pos) == 1600 and 0 <= min(xs) and max(xs) <= 1000


def test_layout_packs_components_without_overlap():
    from app.services.layout import compute_layout

    G = nx.disjoint_union_all([nx.cycle_graph(10), nx.path_graph(4), nx.empty_graph(1)])
    G = nx.relabel_nodes(G, str)
    pos = compute_layout(G)
    assert len(pos) == 15

    def box(nodes):
        xs = [pos[v][0] for v in nodes]
        ys = [pos[v][1] for v in nodes]
        return min(xs), max(xs), min(ys), max(ys)

    a = box([str(i) for i in range(10)])
    b = box([str(i) for i in range(10, 14)])
    # cutiile celor doua componente nu se suprapun
    assert a[1] < b[0] or b[1] < a[0] or a[3] < b[2] or b[3] < a[2]


def test_large_graphs_use_sampled_path_estimates(monkeypatch):
    from app.services import stats

    monkeypatch.setattr(stats, "EXACT_PATH_LIMIT", 10)
    monkeypatch.setattr(stats, "SAMPLE_SOURCES", 30)
    G = nx.cycle_graph(30)  # toate sursele => estimarea e exacta pe un ciclu
    s = stats.graph_stats(G, seed=1)
    assert s["paths_approximate"]
    assert s["diameter"] == 15
    assert s["avg_path_length"] == pytest.approx(nx.average_shortest_path_length(G))
