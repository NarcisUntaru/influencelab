"""Atac / robustete (minimizarea influentei, Tema A): eliminarea succesiva a nodurilor si
marimea relativa a celei mai mari componente conexe.

Curba se calculeaza invers, cu union-find: pornim de la graful fara nodurile eliminate si le
adaugam inapoi in ordine inversa; cea mai mare componenta poate doar sa creasca. Astfel toata
curba costa O((n + m) * alpha(n)) in loc de o cautare de componente dupa fiecare eliminare.
"""

import random

import networkx as nx

MAX_STEPS = 1000
MAX_RANDOM_RUNS = 100


class RobustnessError(ValueError):
    pass


def giant_component_curve(G: nx.Graph, order: list) -> list[float]:
    """Fractia nodurilor (din n initial) aflate in componenta gigant dupa q = 0..len(order)
    eliminari."""
    n = G.number_of_nodes()
    if n == 0:
        return [0.0]
    removed = set(order)
    parent: dict = {}
    size: dict = {}
    best = 0

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def add(v) -> None:
        nonlocal best
        parent[v] = v
        size[v] = 1
        best = max(best, 1)
        for u in G[v]:
            if u in parent:
                a, b = find(u), find(v)
                if a != b:
                    if size[a] < size[b]:
                        a, b = b, a
                    parent[b] = a
                    size[a] += size[b]
                    best = max(best, size[a])

    for v in G:
        if v not in removed:
            add(v)
    curve = [best]
    for v in reversed(order):
        add(v)
        curve.append(best)
    curve.reverse()
    return [c / n for c in curve]


def adaptive_degree_order(G: nx.Graph, steps: int) -> list:
    """Elimina mereu nodul cu gradul cel mai mare in graful ramas (gradul se recalculeaza)."""
    H = G.copy()
    order_idx = {v: i for i, v in enumerate(G)}
    out = []
    for _ in range(min(steps, H.number_of_nodes())):
        v = max(H, key=lambda x: (H.degree(x), -order_idx[x]))
        out.append(v)
        H.remove_node(v)
    return out


def static_order(G: nx.Graph, values: dict, steps: int, higher_first: bool = True) -> list:
    order_idx = {v: i for i, v in enumerate(G)}
    sign = -1 if higher_first else 1

    def key(v):
        x = values.get(v)
        return (x is None, sign * (x if x is not None else 0), order_idx[v])

    return sorted(G, key=key)[:steps]


def attack(
    G: nx.Graph,
    strategies: list[str],
    metric_values: dict[str, dict],
    metric_higher: dict[str, bool],
    steps: int,
    random_runs: int = 20,
    seed: int = 0,
) -> dict:
    n = G.number_of_nodes()
    steps = min(steps, n)
    if steps < 1 or steps > MAX_STEPS:
        raise RobustnessError(f"Numarul de pasi trebuie sa fie intre 1 si {MAX_STEPS}.")
    if not 1 <= random_runs <= MAX_RANDOM_RUNS:
        raise RobustnessError(f"Rularile aleatoare trebuie sa fie intre 1 si {MAX_RANDOM_RUNS}.")

    out = []
    for s in strategies:
        if s == "random":
            nodes = list(G)
            curves = [
                giant_component_curve(G, random.Random(seed + r).sample(nodes, steps))
                for r in range(random_runs)
            ]
            curve = [sum(c[q] for c in curves) / random_runs for q in range(steps + 1)]
            order: list = []
        elif s == "degree_adaptive":
            order = adaptive_degree_order(G, steps)
            curve = giant_component_curve(G, order)
        elif s in metric_values:
            order = static_order(G, metric_values[s], steps, metric_higher[s])
            curve = giant_component_curve(G, order)
        else:
            raise RobustnessError(f"Strategie necunoscuta: {s}")
        out.append(
            {
                "key": s,
                "curve": curve,
                "order": [str(v) for v in order],
                # aria sub curba (normata): mai mica = atac mai eficient
                "area": sum(curve) / len(curve),
            }
        )
    return {"n": n, "steps": steps, "random_runs": random_runs, "seed": seed, "strategies": out}
