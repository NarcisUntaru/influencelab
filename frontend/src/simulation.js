// Utilitare pentru simulare: stari, culori, prag epidemic, top-k.

export const STATE_COLORS = {
  SIR: { S: '#c9d1db', I: '#ec4647', R: '#00b894' },
  IC: { S: '#c9d1db', I: '#f47230', R: '#257de0' },
};

export const STATE_LABELS = {
  SIR: { S: 'Susceptibili (S)', I: 'Infectati (I)', R: 'Recuperati (R)' },
  IC: { S: 'Inactivi', I: 'Activati la pasul curent', R: 'Activati anterior' },
};

// Starea unui nod la pasul t, din momentele de infectare/recuperare ale rularii.
export function stateAt(run, id, t) {
  const inf = run.infected_at[id];
  if (inf === undefined || t < inf) return 'S';
  const rec = run.recovered_at[id];
  return rec !== undefined && t >= rec ? 'R' : 'I';
}

// Pragul epidemic aproximativ beta_c = <k> / (<k^2> - <k>), calculat din muchii.
export function epidemicThreshold(graph) {
  if (!graph || graph.nodes.length === 0) return null;
  const deg = Object.fromEntries(graph.nodes.map((n) => [n.id, 0]));
  graph.edges.forEach((e) => {
    deg[e.source] += 1;
    deg[e.target] += 1;
  });
  const ks = Object.values(deg);
  const k1 = ks.reduce((a, b) => a + b, 0) / ks.length;
  const k2 = ks.reduce((a, b) => a + b * b, 0) / ks.length;
  return k2 > k1 ? k1 / (k2 - k1) : null;
}

export function topK(index, key, k) {
  if (!index) return [];
  const ranks = index.ranks[key];
  return Object.keys(ranks)
    .sort((a, b) => ranks[a] - ranks[b] || a.localeCompare(b, 'ro', { numeric: true }))
    .slice(0, k);
}

// Scala secventiala pentru probabilitatea de infectare (0 = deschis, 1 = rosu inchis).
export function probabilityColor(p) {
  const lo = [238, 241, 245];
  const hi = [179, 38, 30];
  const c = lo.map((l, i) => Math.round(l + (hi[i] - l) * Math.min(Math.max(p, 0), 1)));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}
