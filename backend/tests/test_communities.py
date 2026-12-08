import networkx as nx
import pytest

from app.datasets import load_dataset
from app.services.communities import CommunityError, analyze, vc_index


def test_karate_louvain_regression_from_tema_a():
    r = analyze(load_dataset("karate"), "louvain", seed=3)
    assert len(r["communities"]) == 4
    assert r["modularity"] == pytest.approx(0.419, abs=5e-4)
    # cei doi lideri ajung in comunitati diferite
    assert r["membership"]["0"] != r["membership"]["33"]


def test_louvain_is_reproducible():
    G = load_dataset("lesmis")
    assert analyze(G, "louvain", seed=11) == analyze(G, "louvain", seed=11)


def test_communities_are_a_partition_sorted_by_size():
    G = load_dataset("lesmis")
    r = analyze(G, "louvain", seed=3)
    flat = [v for c in r["communities"] for v in c]
    assert sorted(flat) == sorted(G.nodes())
    sizes = [len(c) for c in r["communities"]]
    assert sizes == sorted(sizes, reverse=True)
    assert all(r["communities"][r["membership"][v]].count(v) == 1 for v in G)


@pytest.mark.parametrize("algorithm", ["label_propagation", "girvan_newman"])
def test_other_algorithms_run(algorithm):
    r = analyze(load_dataset("karate"), algorithm, seed=3)
    assert len(r["communities"]) >= 2
    assert r["modularity"] > 0.1


def test_girvan_newman_refuses_large_graphs():
    G = nx.relabel_nodes(nx.barabasi_albert_graph(300, 3, seed=1), str)
    with pytest.raises(CommunityError):
        analyze(G, "girvan_newman")


def test_vc_counts_distinct_communities_in_closed_neighborhood():
    # doua triunghiuri legate prin nodul "p"
    G = nx.Graph([("a", "b"), ("b", "p"), ("a", "p"), ("p", "x"), ("x", "y"), ("y", "p")])
    G.add_edge("p", "z")
    membership = {"a": 0, "b": 0, "p": 0, "x": 1, "y": 1, "z": 2}
    vc = vc_index(G, membership)
    assert vc["p"] == 3
    assert vc["a"] == 1
    assert vc["x"] == 2


def test_bridges_have_vc_at_least_three():
    r = analyze(load_dataset("karate"), "louvain", seed=3)
    assert r["bridges"]
    assert all(r["vc"][v] >= 3 for v in r["bridges"])
