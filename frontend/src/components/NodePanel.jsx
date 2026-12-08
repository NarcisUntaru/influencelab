import { useMemo } from 'react';
import { fmtMetric } from '../format.js';
import { communityColor } from '../palette.js';
import { CardTitle, HelpButton } from './Help.jsx';

export default function NodePanel({ graph, nodeId, index, communities, simulation, onSelect }) {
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
          <CardTitle help="node">Nod</CardTitle>
          <p className="muted">
            Click pe un nod (in graf sau in tabel) pentru a-i vedea indicatorii.
          </p>
        </section>
      </aside>
    );
  }

  const node = graph.nodes.find((n) => n.id === nodeId);
  const attrs = Object.entries(node?.attrs ?? {});
  const n = graph.nodes.length;
  const comm = communities ? communities.membership[nodeId] : null;
  const vc = communities ? communities.vc[nodeId] : null;

  return (
    <aside className="side right">
      <section className="card">
        <div className="card-head">
          <CardTitle help="node">Nodul {node?.label}</CardTitle>
          <button type="button" className="link" onClick={() => onSelect(null)}>
            Inchide
          </button>
        </div>
        <dl className="kv">
          {comm !== null && (
            <div>
              <dt>Comunitate</dt>
              <dd>
                <span className="dot" style={{ background: communityColor(comm) }} />
                {comm + 1}
              </dd>
            </div>
          )}
          {vc !== null && (
            <div>
              <dt>Vc {vc >= 3 && <span className="badge">punte</span>}</dt>
              <dd>{vc}</dd>
            </div>
          )}
          {simulation && (
            <div>
              <dt title="Fractia rularilor Monte Carlo in care nodul a fost atins">
                Probabilitate de a fi atins
              </dt>
              <dd>{(simulation.node_probability[nodeId] * 100).toFixed(1)}%</dd>
            </div>
          )}
          {attrs.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{String(v)}</dd>
            </div>
          ))}
        </dl>

        <h3 className="with-help">
          Indicatori <HelpButton topic="indicators" />
        </h3>
        {!index && <p className="muted">Se calculeaza...</p>}
        {index && (
          <table className="node-metrics">
            <thead>
              <tr>
                <th>Indicator</th>
                <th>Valoare</th>
                <th title="Locul nodului in clasament (1 = cel mai influent)">Loc</th>
              </tr>
            </thead>
            <tbody>
              {index.definitions.map((d) => (
                <tr key={d.key} title={d.description}>
                  <td>{d.label}</td>
                  <td>{fmtMetric(index.byNode[nodeId]?.[d.key])}</td>
                  <td className="muted">
                    {index.ranks[d.key][nodeId] ?? '-'}/{n}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <h3>Vecini ({neighbors.length})</h3>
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
