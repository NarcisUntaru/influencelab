// Culori si etichete fixe pentru experimente: culoarea urmeaza entitatea, nu pozitia.

export const RANDOM_COLOR = '#8a96a8';

export const IM_METHODS = [
  { key: 'greedy', label: 'Greedy (Monte Carlo)', color: '#257de0' },
  { key: 'degree_discount', label: 'DegreeDiscount', color: '#f47230' },
  { key: 'degree', label: 'Grad maxim', color: '#00b894' },
  { key: 'pagerank', label: 'PageRank', color: '#f2a600' },
  { key: 'random', label: 'Aleator', color: RANDOM_COLOR, dashed: true },
];

export const ATTACK_STRATEGIES = [
  { key: 'betweenness', label: 'Intermediere', color: '#257de0' },
  { key: 'degree', label: 'Grad', color: '#f47230' },
  { key: 'degree_adaptive', label: 'Grad (recalculat)', color: '#00b894' },
  { key: 'pagerank', label: 'PageRank', color: '#f2a600' },
  { key: 'kshell', label: 'k-shell', color: '#ee7fac' },
  { key: 'random', label: 'Aleator', color: RANDOM_COLOR, dashed: true },
];

// Rampa ordinala (o singura nuanta, deschis -> inchis) pentru cele trei valori beta.
export const BETA_RAMP = ['#9cc3f0', '#257de0', '#0d4a8f'];

export const byKey = (list) => Object.fromEntries(list.map((x) => [x.key, x]));

// Componenta conexa cea mai mare dupa eliminarea nodurilor din `removed`.
export function giantComponent(graph, removed) {
  const adj = Object.fromEntries(graph.nodes.map((n) => [n.id, []]));
  graph.edges.forEach((e) => {
    if (removed.has(e.source) || removed.has(e.target)) return;
    adj[e.source].push(e.target);
    adj[e.target].push(e.source);
  });
  const seen = new Set();
  let best = [];
  graph.nodes.forEach(({ id }) => {
    if (seen.has(id) || removed.has(id)) return;
    const comp = [id];
    seen.add(id);
    for (let i = 0; i < comp.length; i += 1) {
      adj[comp[i]].forEach((u) => {
        if (!seen.has(u)) {
          seen.add(u);
          comp.push(u);
        }
      });
    }
    if (comp.length > best.length) best = comp;
  });
  return new Set(best);
}
