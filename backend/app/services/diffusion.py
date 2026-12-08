"""Simularea raspandirii: modelele SIR si IC (Independent Cascade), in timp discret.

Ambele modele folosesc aceleasi trei stari, ca animatia si graficele sa fie comune:
- SIR: S = susceptibil, I = infectat (transmite), R = recuperat;
- IC:  S = inactiv, I = activat la pasul curent (are o singura sansa sa-si activeze vecinii),
       R = activat anterior (ramane activ, dar nu mai transmite).

Toate operatiile aleatoare primesc un `random.Random` injectat, pentru reproductibilitate.
"""

import math
import random
from dataclasses import dataclass

import networkx as nx
import numpy as np

MAX_RUNS = 2000
MAX_STEPS = 500
MAX_SEEDS = 100
# Bugetul de lucru pentru Monte Carlo: runs * muchii.
WORK_BUDGET = 20_000_000


class SimulationError(ValueError):
    pass


@dataclass
class RunResult:
    """O singura rulare: momentul infectarii/recuperarii fiecarui nod (None = niciodata)."""

    infected_at: dict
    recovered_at: dict
    counts: list  # [(S, I, R)] pentru t = 0..T


def epidemic_threshold(G: nx.Graph) -> float | None:
    """Pragul epidemic aproximativ pentru SIR: beta_c = <k> / (<k^2> - <k>)."""
    deg = np.array([d for _, d in G.degree()], dtype=float)
    if deg.size == 0:
        return None
    k1, k2 = deg.mean(), (deg**2).mean()
    return float(k1 / (k2 - k1)) if k2 > k1 else None


def _counts(n: int, infected: int, recovered: int) -> tuple[int, int, int]:
    return (n - infected - recovered, infected, recovered)


def run_sir(
    G: nx.Graph, seeds: list, beta: float, gamma: float, rng: random.Random, max_steps: int
) -> RunResult:
    """La fiecare pas, fiecare nod infectat isi infecteaza fiecare vecin susceptibil cu
    probabilitatea beta, apoi se recupereaza cu probabilitatea gamma."""
    n = G.number_of_nodes()
    infected_at = dict.fromkeys(seeds, 0)
    recovered_at: dict = {}
    active = list(dict.fromkeys(seeds))
    counts = [_counts(n, len(active), 0)]
    t = 0
    while active and t < max_steps:
        t += 1
        new_inf = []
        for u in active:
            for w in G[u]:
                if w not in infected_at and rng.random() < beta:
                    infected_at[w] = t
                    new_inf.append(w)
        still = []
        for u in active:
            if rng.random() < gamma:
                recovered_at[u] = t
            else:
                still.append(u)
        active = still + new_inf
        counts.append(_counts(n, len(active), len(recovered_at)))
    return RunResult(infected_at, recovered_at, counts)


def run_ic(G: nx.Graph, seeds: list, p: float, rng: random.Random, max_steps: int) -> RunResult:
    """Fiecare nod nou activat are o singura sansa sa-si activeze vecinii inactivi (prob. p)."""
    n = G.number_of_nodes()
    infected_at = dict.fromkeys(seeds, 0)
    recovered_at: dict = {}
    frontier = list(dict.fromkeys(seeds))
    counts = [_counts(n, len(frontier), 0)]
    t = 0
    while frontier and t < max_steps:
        t += 1
        nxt = []
        for u in frontier:
            for w in G[u]:
                if w not in infected_at and rng.random() < p:
                    infected_at[w] = t
                    nxt.append(w)
            recovered_at[u] = t
        frontier = nxt
        counts.append(_counts(n, len(frontier), len(recovered_at)))
    return RunResult(infected_at, recovered_at, counts)


def _pad(counts: list, length: int) -> np.ndarray:
    arr = np.array(counts, dtype=float)
    if len(arr) < length:
        arr = np.vstack([arr, np.repeat(arr[-1:], length - len(arr), axis=0)])
    return arr


def simulate(
    G: nx.Graph,
    model: str,
    seeds: list,
    *,
    beta: float = 0.1,
    gamma: float = 1.0,
    p: float = 0.1,
    runs: int = 200,
    max_steps: int = 100,
    seed: int = 0,
) -> dict:
    """O rulare pentru animatie + media pe `runs` rulari Monte Carlo."""
    seeds = list(dict.fromkeys(seeds))
    missing = [s for s in seeds if s not in G]
    if missing:
        raise SimulationError(f"Noduri inexistente: {', '.join(map(str, missing[:5]))}.")
    if not seeds:
        raise SimulationError("Alege cel putin un nod de start.")
    if len(seeds) > MAX_SEEDS:
        raise SimulationError(f"Maxim {MAX_SEEDS} noduri de start.")
    if runs * max(G.number_of_edges(), 1) > WORK_BUDGET:
        allowed = max(1, WORK_BUDGET // max(G.number_of_edges(), 1))
        raise SimulationError(f"Prea multe rulari pentru aceasta retea; maxim {allowed}.")

    if model == "SIR":

        def one(rng: random.Random) -> RunResult:
            return run_sir(G, seeds, beta, gamma, rng, max_steps)
    elif model == "IC":

        def one(rng: random.Random) -> RunResult:
            return run_ic(G, seeds, p, rng, max_steps)
    else:
        raise SimulationError(f"Model necunoscut: {model}")

    sample = one(random.Random(seed))

    mc_rng = random.Random(seed + 1)
    results = [one(mc_rng) for _ in range(runs)]
    length = max(len(r.counts) for r in results)
    stack = np.stack([_pad(r.counts, length) for r in results])  # runs x T x 3
    mean = stack.mean(axis=0)
    finals = np.array([len(r.infected_at) for r in results], dtype=float)
    hits: dict = dict.fromkeys(G, 0)
    for r in results:
        for v in r.infected_at:
            hits[v] += 1

    n = G.number_of_nodes()
    return {
        "model": model,
        "seeds": [str(s) for s in seeds],
        "beta_c": epidemic_threshold(G),
        "run": {
            "steps": len(sample.counts) - 1,
            "infected_at": {str(v): t for v, t in sample.infected_at.items()},
            "recovered_at": {str(v): t for v, t in sample.recovered_at.items()},
            "counts": [list(c) for c in sample.counts],
            "final_size": len(sample.infected_at),
        },
        "mean": {
            "S": mean[:, 0].tolist(),
            "I": mean[:, 1].tolist(),
            "R": mean[:, 2].tolist(),
        },
        "final_mean": float(finals.mean()),
        "final_std": float(finals.std(ddof=1)) if runs > 1 else 0.0,
        "final_fraction": float(finals.mean() / n) if n else 0.0,
        "node_probability": {str(v): hits[v] / runs for v in G},
        "runs": runs,
    }


def spread_from_single_node(G: nx.Graph, node, beta: float, runs: int, rng: random.Random) -> float:
    """Influenta SIR a unui nod (ca in Tema A: gamma = 1, fiecare infectat transmite o runda)."""
    total = 0
    for _ in range(runs):
        total += len(run_sir(G, [node], beta, 1.0, rng, math.inf).infected_at)
    return total / runs
