"""Maximizarea influentei in modelul IC (Tema A): Greedy cu Monte Carlo si euristici.

Greedy foloseste optimizarea CELF (Leskovec et al., 2007): castigurile marginale pot doar
sa scada (submodularitate), deci un candidat se reevalueaza doar cand ajunge in varful cozii.
Rezultatul este acelasi ca la Greedy simplu, cu mult mai putine simulari.
"""

import heapq
import random
from collections.abc import Callable

import networkx as nx

from app.jobs import Report

METHODS = {
    "greedy": "Greedy (Monte Carlo)",
    "degree_discount": "DegreeDiscount",
    "degree": "Grad maxim",
    "pagerank": "PageRank",
    "random": "Aleator",
}
MAX_K = 50
GREEDY_BUDGET = 6_000_000  # n * runs pentru Greedy
EVAL_BUDGET = 3_000_000  # k * metode * eval_runs


class MaximizationError(ValueError):
    pass


def ic_spread(G: nx.Graph, S: list, p: float, runs: int, rng: random.Random) -> float:
    """Media numarului de noduri activate de multimea S (modelul Independent Cascade)."""
    total = 0
    rand = rng.random
    for _ in range(runs):
        active = set(S)
        frontier = list(active)
        while frontier:
            nxt = []
            for u in frontier:
                for w in G[u]:
                    if w not in active and rand() < p:
                        active.add(w)
                        nxt.append(w)
            frontier = nxt
        total += len(active)
    return total / runs


def celf_greedy(
    G: nx.Graph,
    k: int,
    p: float,
    runs: int,
    rng: random.Random,
    progress: Callable[[float], None] = lambda _: None,
) -> list:
    nodes = list(G)
    n = len(nodes)
    heap = []
    for i, v in enumerate(nodes):
        gain = ic_spread(G, [v], p, runs, rng)
        heapq.heappush(heap, (-gain, i, v, 0))  # (castig negativ, ordine stabila, nod, iteratia)
        if i % 4 == 0:
            progress((i + 1) / n / k)
    first = heapq.heappop(heap)
    S, sigma = [first[2]], -first[0]
    progress(1 / k)
    while len(S) < k and heap:
        neg, i, v, it = heapq.heappop(heap)
        if it == len(S):
            S.append(v)
            sigma += -neg
            progress(len(S) / k)
        else:
            gain = ic_spread(G, S + [v], p, runs, rng) - sigma
            heapq.heappush(heap, (-gain, i, v, len(S)))
    return S


def degree_discount(G: nx.Graph, k: int, p: float) -> list:
    """DegreeDiscountIC (Chen et al., 2009): dd_v = d_v - 2 t_v - (d_v - t_v) t_v p.

    Formula corecta; in textul lui Wu apare o greseala de semn (semnalata in Tema A).
    """
    d = dict(G.degree())
    dd = dict(d)
    t = dict.fromkeys(G, 0)
    order = {v: i for i, v in enumerate(G)}
    S: list = []
    chosen: set = set()
    for _ in range(min(k, G.number_of_nodes())):
        u = max((v for v in G if v not in chosen), key=lambda v: (dd[v], -order[v]))
        S.append(u)
        chosen.add(u)
        for v in G[u]:
            if v in chosen:
                continue
            t[v] += 1
            dd[v] = d[v] - 2 * t[v] - (d[v] - t[v]) * t[v] * p
    return S


def top_k(G: nx.Graph, score: dict, k: int) -> list:
    order = {v: i for i, v in enumerate(G)}
    return sorted(G, key=lambda v: (-score[v], order[v]))[:k]


def maximize(
    G: nx.Graph,
    k: int,
    p: float,
    methods: list[str],
    runs: int = 500,
    eval_runs: int = 1000,
    random_sets: int = 20,
    seed: int = 0,
    report: Report = lambda *_: None,
) -> dict:
    n = G.number_of_nodes()
    unknown = [m for m in methods if m not in METHODS]
    if unknown:
        raise MaximizationError(f"Metode necunoscute: {', '.join(unknown)}.")
    if not methods:
        raise MaximizationError("Alege cel putin o metoda.")
    if not 1 <= k <= min(MAX_K, n):
        raise MaximizationError(f"k trebuie sa fie intre 1 si {min(MAX_K, n)}.")
    if "greedy" in methods and n * runs > GREEDY_BUDGET:
        raise MaximizationError(
            f"Greedy e prea costisitor pentru {n} noduri cu {runs} rulari; "
            f"foloseste cel mult {max(1, GREEDY_BUDGET // n)} rulari."
        )
    if k * len(methods) * eval_runs > EVAL_BUDGET:
        raise MaximizationError("Prea multe rulari de evaluare pentru acest k; micsoreaza-le.")

    H = nx.Graph()  # copie neponderata, cu ordinea nodurilor pastrata
    H.add_nodes_from(G)
    H.add_edges_from(G.edges())
    G = H
    greedy_share = 0.6 if "greedy" in methods else 0.0

    seeds: dict[str, list] = {}
    if "greedy" in methods:
        report(0.0, "Greedy: alegerea semintelor")
        seeds["greedy"] = celf_greedy(
            G, k, p, runs, random.Random(seed), lambda f: report(greedy_share * f, None)
        )
    if "degree_discount" in methods:
        seeds["degree_discount"] = degree_discount(G, k, p)
    if "degree" in methods:
        seeds["degree"] = top_k(G, dict(G.degree()), k)
    if "pagerank" in methods:
        seeds["pagerank"] = top_k(G, nx.pagerank(G, alpha=0.85), k)

    # Evaluare: aceleasi numere aleatoare pentru fiecare metoda (comparatie corecta).
    report(greedy_share, "Evaluarea curbelor sigma(k)")
    curves: dict[str, list[float]] = {}
    total = len(methods) * k
    done = 0
    for m in methods:
        if m == "random":
            continue
        curve = []
        for j in range(1, k + 1):
            curve.append(ic_spread(G, seeds[m][:j], p, eval_runs, random.Random(seed + 1000 + j)))
            done += 1
            report(greedy_share + (1 - greedy_share) * done / total, None)
        curves[m] = curve
    if "random" in methods:
        nodes = list(G)
        per_set = max(1, eval_runs // random_sets)
        curve = []
        for j in range(1, k + 1):
            vals = [
                ic_spread(
                    G,
                    random.Random(seed + 31 * j + r).sample(nodes, j),
                    p,
                    per_set,
                    random.Random(seed + 7000 + 97 * j + r),
                )
                for r in range(random_sets)
            ]
            curve.append(sum(vals) / len(vals))
            done += 1
            report(greedy_share + (1 - greedy_share) * done / total, None)
        curves["random"] = curve

    return {
        "k": k,
        "p": p,
        "runs": runs,
        "eval_runs": eval_runs,
        "seed": seed,
        "n": n,
        "methods": [
            {
                "key": m,
                "label": METHODS[m],
                "seeds": [str(v) for v in seeds.get(m, [])],
                "sigma": curves[m],
            }
            for m in methods
        ],
    }
