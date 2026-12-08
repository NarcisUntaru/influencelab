import { useMemo, useState } from 'react';
import { downloadCsv } from '../download.js';
import { fmtMetric } from '../format.js';
import { communityColor } from '../palette.js';
import { HelpButton } from './Help.jsx';

const PAGE = 100;

function compareValues(a, b) {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1; // valorile lipsa la final
  if (b === null || b === undefined) return -1;
  if (typeof a === 'string') return a.localeCompare(b, 'ro', { numeric: true });
  return a - b;
}

export default function MetricsTable({ index, communities, selected, onSelect, fileBase }) {
  const [sort, setSort] = useState({ key: 'degree', dir: 'desc' });
  const [limit, setLimit] = useState(PAGE);

  const columns = useMemo(() => {
    if (!index) return [];
    return [
      { key: 'id', label: 'Nod', title: 'Identificatorul nodului' },
      { key: 'community', label: 'Com.', title: 'Comunitatea (dupa ultima detectie)' },
      { key: 'vc', label: 'Vc', title: 'Numarul de comunitati din vecinatatea inchisa' },
      ...index.definitions.map((d) => ({
        key: d.key,
        label: d.label,
        title: d.description + (index.approximate.includes(d.key) ? ' (aproximat)' : ''),
      })),
    ];
  }, [index]);

  const rows = useMemo(() => {
    if (!index) return [];
    const list = index.ids.map((id) => ({
      id,
      community: communities ? communities.membership[id] + 1 : null,
      vc: communities ? communities.vc[id] : null,
      ...index.byNode[id],
    }));
    const sign = sort.dir === 'asc' ? 1 : -1;
    return list.sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      // lipsurile raman la final indiferent de directie
      if (av === null || av === undefined || bv === null || bv === undefined) {
        return compareValues(av, bv);
      }
      return sign * compareValues(av, bv) || compareValues(a.id, b.id);
    });
  }, [index, communities, sort]);

  if (!index) return <div className="graph-empty">Se calculeaza indicatorii...</div>;

  const toggle = (key) =>
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: key === 'id' ? 'asc' : 'desc' },
    );

  const exportCsv = () => {
    const header = ['nod', 'comunitate', 'vc', ...index.definitions.map((d) => d.key)];
    const data = rows.map((r) => [
      r.id,
      r.community,
      r.vc,
      ...index.definitions.map((d) => r[d.key]),
    ]);
    downloadCsv(`${fileBase || 'retea'}-indicatori.csv`, header, data);
  };

  return (
    <div className="table-wrap">
      <div className="table-bar">
        <span className="hint">
          {rows.length} noduri - click pe antet pentru sortare, pe rand pentru detalii
        </span>
        <div className="table-actions">
          <HelpButton topic="indicators" />
          <button type="button" onClick={exportCsv}>
            Export CSV
          </button>
        </div>
      </div>
      <table className="metrics">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} title={c.title} onClick={() => toggle(c.key)}>
                {c.label}
                {index.approximate.includes(c.key) && '*'}
                <span className="sort">
                  {sort.key === c.key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, limit).map((r) => (
            <tr
              key={r.id}
              className={r.id === selected ? 'selected' : ''}
              onClick={() => onSelect(r.id)}
            >
              <td className="node-cell">{r.id}</td>
              <td>
                {r.community !== null && (
                  <>
                    <span className="dot" style={{ background: communityColor(r.community - 1) }} />
                    {r.community}
                  </>
                )}
              </td>
              <td className={r.vc >= 3 ? 'strong' : ''}>{r.vc ?? '-'}</td>
              {index.definitions.map((d) => (
                <td key={d.key}>{fmtMetric(r[d.key])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > limit && (
        <button type="button" className="more" onClick={() => setLimit((l) => l + PAGE)}>
          Arata inca {Math.min(PAGE, rows.length - limit)} (din {rows.length})
        </button>
      )}
      {index.approximate.length > 0 && (
        <small className="hint block">* aproximat prin esantionare (retea mare).</small>
      )}
    </div>
  );
}
