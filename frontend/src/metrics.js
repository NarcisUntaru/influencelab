// Transforma raspunsul /metrics (pe coloane) in structuri usor de folosit in UI.

export function indexMetrics(metrics) {
  if (!metrics) return null;
  const { node_ids: ids, definitions, values } = metrics;
  const byNode = Object.fromEntries(ids.map((id) => [id, {}]));
  const ranks = {};
  const ranges = {};
  definitions.forEach(({ key, higher_is_more_influential: higher }) => {
    const col = values[key];
    ids.forEach((id, i) => {
      byNode[id][key] = col[i];
    });
    const present = col.filter((v) => v !== null);
    ranges[key] = { min: Math.min(...present), max: Math.max(...present) };
    // rangul 1 = cel mai influent; valorile egale primesc acelasi rang
    const order = ids
      .map((id, i) => [id, col[i]])
      .filter(([, v]) => v !== null)
      .sort((a, b) => (higher ? b[1] - a[1] : a[1] - b[1]));
    ranks[key] = {};
    order.forEach(([id, v], pos) => {
      const prev = pos > 0 ? order[pos - 1] : null;
      ranks[key][id] = prev && prev[1] === v ? ranks[key][prev[0]] : pos + 1;
    });
  });
  return { ids, definitions, byNode, ranks, ranges, approximate: metrics.approximate };
}

// Marimea nodului: radacina patrata din valoarea normalizata, pentru contrast lizibil.
export function sizeFor(value, range, higherIsMore, minSize = 18, maxSize = 60) {
  if (value === null || value === undefined || !range) return minSize;
  const span = range.max - range.min;
  let t = span > 0 ? (value - range.min) / span : 0.5;
  if (!higherIsMore) t = 1 - t;
  return minSize + (maxSize - minSize) * Math.sqrt(t);
}
