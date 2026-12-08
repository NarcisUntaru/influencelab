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
