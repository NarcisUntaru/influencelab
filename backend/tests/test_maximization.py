import random

import networkx as nx
import pytest

from app.datasets import load_dataset
from app.services.maximization import (
    MaximizationError,
    celf_greedy,
    degree_discount,
    ic_spread,
    maximize,
)


def _plain_greedy(G, k, p, runs, seed):
    rng = random.Random(seed)
    S = []
    for _ in range(k):
        S.append(
            max((v for v in G if v not in S), key=lambda v: ic_spread(G, S + [v], p, runs, rng))
        )
    return S


def test_ic_spread_extremes():
    G = nx.path_graph(5)
    assert ic_spread(G, [0], 1.0, 10, random.Random(1)) == 5
    assert ic_spread(G, [0, 4], 0.0, 10, random.Random(1)) == 2


def test_celf_with_p1_covers_each_component_once():
    # cu p = 1 influenta = marimea componentei; Greedy alege cate un nod din fiecare componenta
    G = nx.disjoint_union_all([nx.complete_graph(6), nx.complete_graph(4), nx.path_graph(2)])
    S = celf_greedy(G, 3, 1.0, 5, random.Random(0))
    comps = [c for c in nx.connected_components(G)]
    assert sorted(next(i for i, c in enumerate(comps) if v in c) for v in S) == [0, 1, 2]
    assert ic_spread(G, S, 1.0, 5, random.Random(0)) == 12


def test_celf_matches_plain_greedy_on_star():
    G = nx.star_graph(10)
    assert celf_greedy(G, 1, 0.3, 300, random.Random(0)) == [0]
    assert _plain_greedy(G, 1, 0.3, 300, 0) == [0]


def test_degree_discount_formula_by_hand():
    # nodul 0 are gradul 3; dupa alegerea lui, vecinul 1 (grad 3) primeste
    # dd = 3 - 2*1 - (3-1)*1*p
    G = nx.Graph([(0, 1), (0, 2), (0, 3), (1, 4), (1, 5), (6, 7), (6, 8)])
    p = 0.1
    S = degree_discount(G, 2, p)
    assert S[0] == 0
    # 1: 3 - 2 - 2*0.1 = 0.8 ; 6: grad 2, nediscountat -> castiga 6
    assert S[1] == 6


def test_degree_discount_uses_correct_sign():
    # fara corectie (semn gresit) nodul vecin ar fi preferat; cu formula Chen, nu
    G = nx.Graph([(0, 1), (0, 2), (0, 3), (0, 4), (1, 2), (1, 3), (1, 4), (5, 6), (5, 7), (5, 8)])
    S = degree_discount(G, 2, 0.1)
    assert S == [0, 5]


def test_maximize_on_karate_greedy_beats_random():
    G = load_dataset("karate")
    r = maximize(G, 4, 0.1, ["greedy", "degree_discount", "random"], runs=300, eval_runs=500)
    by = {m["key"]: m for m in r["methods"]}
    assert by["greedy"]["seeds"][0] in {"0", "33"}
    assert len(by["greedy"]["seeds"]) == 4
    assert by["greedy"]["sigma"][-1] > by["random"]["sigma"][-1]
    assert by["random"]["seeds"] == []
    # sigma creste cu k
    sigma = by["greedy"]["sigma"]
    assert all(sigma[i] <= sigma[i + 1] + 0.5 for i in range(len(sigma) - 1))


def test_maximize_is_reproducible_and_reports_progress():
    G = load_dataset("karate")
    seen = []
    a = maximize(
        G,
        2,
        0.1,
        ["greedy", "degree"],
        runs=50,
        eval_runs=50,
        seed=4,
        report=lambda p, m=None: seen.append(p),
    )
    b = maximize(G, 2, 0.1, ["greedy", "degree"], runs=50, eval_runs=50, seed=4)
    assert a == b
    assert seen and max(seen) <= 1.0 and seen == sorted(seen)


@pytest.mark.parametrize(
    "kwargs, fragment",
    [
        (dict(k=0, methods=["degree"]), "k trebuie"),
        (dict(k=2, methods=["foo"]), "necunoscute"),
        (dict(k=2, methods=[]), "cel putin"),
        (dict(k=2, methods=["greedy"], runs=10**6), "prea costisitor"),
    ],
)
def test_validation(kwargs, fragment):
    with pytest.raises(MaximizationError, match=fragment):
        maximize(load_dataset("karate"), p=0.1, **kwargs)
