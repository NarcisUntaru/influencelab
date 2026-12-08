import random

import networkx as nx
import pytest

from app.datasets import load_dataset
from app.services.diffusion import (
    SimulationError,
    epidemic_threshold,
    run_ic,
    run_sir,
    simulate,
    spread_from_single_node,
)


@pytest.fixture(scope="module")
def karate():
    return load_dataset("karate")


def test_counts_are_consistent(karate):
    r = run_sir(karate, ["0"], 0.3, 0.4, random.Random(1), 100)
    assert all(sum(c) == 34 for c in r.counts)
    assert r.counts[-1][1] == 0  # epidemia s-a stins
    assert r.counts[-1][2] == len(r.infected_at)
    assert set(r.recovered_at) == set(r.infected_at)


def test_beta_zero_infects_only_seeds(karate):
    r = run_sir(karate, ["0", "33"], 0.0, 0.5, random.Random(1), 100)
    assert set(r.infected_at) == {"0", "33"}


def test_beta_one_gamma_one_is_breadth_first_search():
    G = nx.relabel_nodes(nx.path_graph(6), str)
    r = run_sir(G, ["0"], 1.0, 1.0, random.Random(1), 100)
    assert r.infected_at == {str(i): i for i in range(6)}
    assert len(r.counts) - 1 == 6  # ultimul nod se recupereaza la pasul 6


def test_ic_extremes(karate):
    assert len(run_ic(karate, ["5"], 1.0, random.Random(1), 100).infected_at) == 34
    assert set(run_ic(karate, ["5"], 0.0, random.Random(1), 100).infected_at) == {"5"}


def test_ic_states_last_one_step(karate):
    r = run_ic(karate, ["0"], 0.3, random.Random(4), 100)
    for v, t in r.infected_at.items():
        assert r.recovered_at[v] == t + 1


def test_simulation_is_reproducible(karate):
    a = simulate(karate, "SIR", ["33"], beta=0.2, gamma=0.3, runs=50, seed=9)
    b = simulate(karate, "SIR", ["33"], beta=0.2, gamma=0.3, runs=50, seed=9)
    c = simulate(karate, "SIR", ["33"], beta=0.2, gamma=0.3, runs=50, seed=10)
    assert a == b
    assert a["run"] != c["run"] or a["mean"] != c["mean"]


def test_simulation_aggregates(karate):
    r = simulate(karate, "IC", ["0"], p=0.1, runs=300, seed=1)
    assert r["node_probability"]["0"] == 1.0
    assert 1 <= r["final_mean"] <= 34
    assert r["final_fraction"] == pytest.approx(r["final_mean"] / 34)
    # la final, media activatilor = media marimii finale
    assert r["mean"]["I"][-1] + r["mean"]["R"][-1] == pytest.approx(r["final_mean"])
    lengths = {len(v) for v in r["mean"].values()}
    assert len(lengths) == 1


def test_hub_spreads_more_than_periphery(karate):
    # scenariul din demonstratie: nodul 33 vs nodul 16
    hub = simulate(karate, "SIR", ["33"], beta=0.2, gamma=0.3, runs=400, seed=1)
    leaf = simulate(karate, "SIR", ["16"], beta=0.2, gamma=0.3, runs=400, seed=1)
    assert hub["final_mean"] > leaf["final_mean"]


def test_epidemic_threshold():
    assert epidemic_threshold(nx.cycle_graph(10)) == pytest.approx(1.0)  # k=2: 2/(4-2)
    assert epidemic_threshold(nx.complete_graph(5)) == pytest.approx(1 / 3)


def test_karate_threshold_matches_tema_a_formula(karate):
    deg = [d for _, d in karate.degree()]
    k1 = sum(deg) / len(deg)
    k2 = sum(d * d for d in deg) / len(deg)
    assert epidemic_threshold(karate) == pytest.approx(k1 / (k2 - k1))


def test_single_node_spread_with_full_transmission(karate):
    assert spread_from_single_node(karate, "0", 1.0, 3, random.Random(1)) == 34


@pytest.mark.parametrize(
    "kwargs, fragment",
    [
        (dict(model="SIR", seeds=["nope"]), "inexistente"),
        (dict(model="SIR", seeds=[]), "cel putin"),
        (dict(model="XYZ", seeds=["0"]), "necunoscut"),
        (dict(model="SIR", seeds=["0"], runs=10**6), "Prea multe"),
    ],
)
def test_validation(karate, kwargs, fragment):
    with pytest.raises(SimulationError, match=fragment):
        simulate(karate, **kwargs)
