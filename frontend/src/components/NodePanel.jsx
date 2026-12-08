import { useMemo } from 'react';

export default function NodePanel({ graph, nodeId, onSelect }) {
  const neighbors = useMemo(() => {
    if (!graph || nodeId === null) return [];
    const out = [];
    graph.edges.forEach((e) => {
      if (e.source === nodeId) out.push(e.target);
      else if (e.target === nodeId) out.push(e.source);
    });
    return out.sort((a, b) => a.localeCompare(b, 'ro', { numeric: true }));
  }, [graph, nodeId]);

  if (!graph || nodeId === null) {
    return (
      <aside className="side right">
        <section className="card">
          <h2>Nod</h2>
          <p className="muted">Click pe un nod pentru a-i vedea detaliile.</p>
        </section>
      </aside>
    );
  }

  const node = graph.nodes.find((n) => n.id === nodeId);
  const attrs = Object.entries(node?.attrs ?? {});

  return (
    <aside className="side right">
      <section className="card">
        <div className="card-head">
          <h2>Nodul {node?.label}</h2>
          <button type="button" className="link" onClick={() => onSelect(null)}>
            Inchide
          </button>
        </div>
        <dl className="kv">
          <div>
            <dt>Grad</dt>
            <dd>{neighbors.length}</dd>
          </div>
          {attrs.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{String(v)}</dd>
            </div>
          ))}
        </dl>
        <h3>Vecini</h3>
        <div className="chips">
          {neighbors.map((v) => (
            <button key={v} type="button" className="chip" onClick={() => onSelect(v)}>
              {v}
            </button>
          ))}
        </div>
      </section>
    </aside>
  );
}
