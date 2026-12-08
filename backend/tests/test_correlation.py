import networkx as nx
import pytest

from app.datasets import load_dataset
from app.services.correlation import CorrelationError, kendall_correlation


def test_degree_correlates_with_sir_spread_on_karate():
    G = load_dataset("karate")
    deg = dict(G.degree())
    const = dict.fromkeys(G, 1.0)
    r = kendall_correlation(G, {"degree": deg, "const": const}, {"degree": "Grad"}, runs=300)
    rows = {row["key"]: row for row in r["rows"]}
    assert len(r["betas"]) == 3
    assert r["betas"][1] == pytest.approx(r["beta_c"])
    assert all(t > 0.5 for t in rows["degree"]["tau"])
    assert rows["degree"]["label"] == "Grad"
    assert rows["const"]["tau"] == [None, None, None]  # indicator constant -> tau nedefinit
    assert len(r["spread"][0]) == 34


def test_budget_is_enforced():
    G = nx.path_graph(2000)
    with pytest.raises(CorrelationError, match="Prea multe"):
        kendall_correlation(G, {}, {}, runs=5000)
