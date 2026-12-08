import random

import networkx as nx
import pytest

from app.datasets import load_dataset
from app.services.robustness import (
    RobustnessError,
    adaptive_degree_order,
    attack,
    giant_component_curve,
    static_order,
)


def _naive_curve(G, order):
    H = G.copy()
    n = G.number_of_nodes()
    out = [max(len(c) for c in nx.connected_components(H)) / n]
    for v in order:
        H.remove_node(v)
        out.append(max((len(c) for c in nx.connected_components(H)), default=0) / n)
    return out


@pytest.mark.parametrize("seed", [0, 1, 2])
def test_union_find_curve_matches_naive(seed):
    G = load_dataset("lesmis")
    order = random.Random(seed).sample(list(G), 40)
    assert giant_component_curve(G, order) == pytest.approx(_naive_curve(G, order))


def test_removing_star_center_shatters_graph():
    G = nx.star_graph(9)
    assert giant_component_curve(G, [0]) == pytest.approx([1.0, 0.1])


def test_static_order_respects_direction():
    G = nx.path_graph(3)
    vals = {0: 1, 1: 5, 2: 3}
    assert static_order(G, vals, 3, True) == [1, 2, 0]
    assert static_order(G, vals, 3, False) == [0, 2, 1]


def test_adaptive_degree_recomputes():
    # dupa eliminarea centrului 0, nodul 5 (grad 2 in componenta lui) devine maxim
    G = nx.Graph([(0, 1), (0, 2), (0, 3), (0, 4), (5, 6), (5, 7), (1, 2)])
    assert adaptive_degree_order(G, 2) == [0, 5]


def test_targeted_attack_beats_random_on_lesmis():
    G = load_dataset("lesmis")
    btw = nx.betweenness_centrality(G)
    r = attack(G, ["betweenness", "random"], {"betweenness": btw}, {"betweenness": True}, 15, 30)
    by = {s["key"]: s for s in r["strategies"]}
    assert len(by["betweenness"]["curve"]) == 16
    assert by["betweenness"]["curve"][-1] < by["random"]["curve"][-1]
    assert by["betweenness"]["area"] < by["random"]["area"]
    assert by["random"]["order"] == []


def test_attack_validation():
    G = nx.path_graph(5)
    with pytest.raises(RobustnessError, match="necunoscuta"):
        attack(G, ["foo"], {}, {}, 3)
    with pytest.raises(RobustnessError, match="aleatoare"):
        attack(G, ["random"], {}, {}, 3, random_runs=0)
