"""Seturile de date incluse in aplicatie (toate vin din NetworkX)."""

from collections.abc import Callable
from dataclasses import dataclass

import networkx as nx


@dataclass(frozen=True)
class Dataset:
    id: str
    name: str
    description: str
    loader: Callable[[], nx.Graph]


def _karate() -> nx.Graph:
    # Ca in Tema A: graful neponderat construit din lista de muchii. Ordinea nodurilor
    # conteaza pentru Louvain (care amesteca nodurile cu seed), deci o pastram identica.
    src = nx.karate_club_graph()
    G = nx.Graph(src.edges())
    nx.set_node_attributes(G, dict(src.nodes(data="club")), "club")
    return G


def _les_miserables() -> nx.Graph:
    src = nx.les_miserables_graph()
    G = nx.Graph()
    G.add_nodes_from(src.nodes())
    G.add_edges_from(src.edges())
    return G


def _florentine() -> nx.Graph:
    return nx.Graph(nx.florentine_families_graph())


DATASETS: dict[str, Dataset] = {
    d.id: d
    for d in [
        Dataset(
            "karate",
            "Zachary Karate Club",
            "Clubul de karate studiat de Zachary (1977): 34 de membri si 78 de prietenii; "
            "clubul s-a scindat in doua tabere.",
            _karate,
        ),
        Dataset(
            "lesmis",
            "Les Miserables",
            "Co-aparitia personajelor din romanul lui Victor Hugo: 77 de personaje, "
            "254 de legaturi.",
            _les_miserables,
        ),
        Dataset(
            "florentine",
            "Familiile florentine",
            "Aliantele prin casatorie dintre familiile florentine din secolul XV "
            "(Padgett): 15 familii, 20 de legaturi.",
            _florentine,
        ),
    ]
}


def load_dataset(dataset_id: str) -> nx.Graph:
    """Intoarce o copie proaspata a setului, cu nodurile etichetate ca siruri."""
    if dataset_id not in DATASETS:
        raise KeyError(dataset_id)
    G = DATASETS[dataset_id].loader()
    # Ordinea de inserare se pastreaza, deci algoritmii cu seed raman reproductibili.
    return nx.relabel_nodes(G, {v: str(v) for v in G}, copy=True)
