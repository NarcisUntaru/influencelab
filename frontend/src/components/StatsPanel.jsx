import { CardTitle } from './Help.jsx';
import { fmt } from '../format.js';

export default function StatsPanel({ summary }) {
  if (!summary) return null;
  const s = summary.stats;
  const pathNote = [
    s.paths_on_giant && 'pe componenta gigant',
    s.paths_approximate && 'estimat',
  ].filter(Boolean);
  const rows = [
    ['Noduri (n)', fmt(s.n)],
    ['Muchii (m)', fmt(s.m)],
    ['Densitate', fmt(s.density)],
    ['Grad mediu', fmt(s.avg_degree, 2)],
    ['Clustering mediu', fmt(s.avg_clustering)],
    ['Distanta medie', fmt(s.avg_path_length)],
    ['Diametru', fmt(s.diameter)],
    ['Componente conexe', fmt(s.components)],
  ];
  return (
    <section className="card">
      <CardTitle help="stats">Statistici</CardTitle>
      <p className="muted">{summary.name}</p>
      <dl className="kv">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {pathNote.length > 0 && (
        <small className="hint">Distanta medie si diametrul: {pathNote.join(', ')}.</small>
      )}
      {summary.warnings?.map((w) => (
        <p key={w} className="warning">
          {w}
        </p>
      ))}
    </section>
  );
}
