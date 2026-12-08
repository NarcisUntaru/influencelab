"""Detectia comunitatilor si indicatorul Vc (numarul de comunitati din vecinatatea inchisa)."""

import networkx as nx

ALGORITHMS = {
    "louvain": "Louvain",
    "label_propagation": "Propagarea etichetelor",
    "girvan_newman": "Girvan-Newman",
}
GIRVAN_NEWMAN_MAX_EDGES = 400
BRIDGE_VC = 3


class CommunityError(ValueError):
    pass


def _girvan_newman(G: nx.Graph) -> list[set]:
    """Alege nivelul din dendrograma Girvan-Newman cu modularitatea maxima."""
    if G.number_of_edges() > GIRVAN_NEWMAN_MAX_EDGES:
        raise CommunityError(
            f"Girvan-Newman e prea lent pentru retele cu peste {GIRVAN_NEWMAN_MAX_EDGES} de muchii."
            " Foloseste Louvain."
        )
    best = [set(c) for c in nx.connected_components(G)]
    best_q = nx.community.modularity(G, best)
    for level in nx.community.girvan_newman(G):
        q = nx.community.modularity(G, level)
        if q > best_q:
            best, best_q = [set(c) for c in level], q
        if len(level) >= G.number_of_nodes() // 2:
            break
    return best


def detect(G: nx.Graph, algorithm: str = "louvain", seed: int = 3, resolution: float = 1.0) -> list:
    G = nx.Graph(G)  # copie neponderata, ca in Tema A
    for _, _, d in G.edges(data=True):
        d.clear()
    if algorithm == "louvain":
        comms = nx.community.louvain_communities(G, seed=seed, resolution=resolution)
    elif algorithm == "label_propagation":
        comms = nx.community.asyn_lpa_communities(G, seed=seed)
    elif algorithm == "girvan_newman":
        comms = _girvan_newman(G)
    else:
        raise CommunityError(f"Algoritm necunoscut: {algorithm}")
    # ordonare stabila: dupa marime descrescator, apoi dupa primul nod in ordinea grafului
    order = {v: i for i, v in enumerate(G)}
    comms = [sorted(c, key=order.__getitem__) for c in comms]
    return sorted(comms, key=lambda c: (-len(c), order[c[0]]))


def vc_index(G: nx.Graph, membership: dict) -> dict:
    """Vc(v) = numarul de comunitati distincte in vecinatatea inchisa a lui v."""
    return {v: len({membership[u] for u in G[v]} | {membership[v]}) for v in G}


def analyze(
    G: nx.Graph, algorithm: str = "louvain", seed: int = 3, resolution: float = 1.0
) -> dict:
    comms = detect(G, algorithm, seed, resolution)
    membership = {v: i for i, c in enumerate(comms) for v in c}
    vc = vc_index(G, membership)
    return {
        "algorithm": algorithm,
        "seed": seed,
        "resolution": resolution,
        "modularity": nx.community.modularity(G, comms, weight=None),
        "communities": [[str(v) for v in c] for c in comms],
        "membership": {str(v): i for v, i in membership.items()},
        "vc": {str(v): k for v, k in vc.items()},
        "bridges": [str(v) for v in G if vc[v] >= BRIDGE_VC],
    }
