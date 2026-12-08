import { useState } from 'react';
import { CardTitle } from './Help.jsx';
import { fmt } from '../format.js';
import { communityColor } from '../palette.js';

const ALGORITHMS = [
  { id: 'louvain', label: 'Louvain' },
  { id: 'label_propagation', label: 'Propagarea etichetelor' },
  { id: 'girvan_newman', label: 'Girvan-Newman' },
];

export default function CommunityPanel({
  result,
  loading,
  onRun,
  showBridges,
  onShowBridges,
  onSelect,
}) {
  const [algorithm, setAlgorithm] = useState('louvain');
  const [seed, setSeed] = useState(3);
  const [resolution, setResolution] = useState(1);

  const usesSeed = algorithm !== 'girvan_newman';
  const run = (e) => {
    e.preventDefault();
    onRun({
      algorithm,
      seed: Number(seed) || 0,
      resolution: Number(resolution) || 1,
    });
  };

  return (
    <section className="card">
      <CardTitle help="communities">Comunitati</CardTitle>
      <form onSubmit={run}>
        <label className="field">
          <span>Algoritm</span>
          <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value)}>
            {ALGORITHMS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        <div className="row">
          <label className="field">
            <span>Seed</span>
            <input
              type="number"
              min="0"
              value={seed}
              disabled={!usesSeed}
              onChange={(e) => setSeed(e.target.value)}
            />
          </label>
          {algorithm === 'louvain' && (
            <label className="field">
              <span>Rezolutie</span>
              <input
                type="number"
                min="0.1"
                max="10"
                step="0.1"
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
              />
            </label>
          )}
        </div>
        <button type="submit" className="primary" disabled={loading}>
          {loading ? 'Se calculeaza...' : 'Detecteaza comunitatile'}
        </button>
      </form>

      {result && (
        <>
          <dl className="kv">
            <div>
              <dt>Modularitate Q</dt>
              <dd>{fmt(result.modularity)}</dd>
            </div>
            <div>
              <dt>Comunitati</dt>
              <dd>{result.communities.length}</dd>
            </div>
          </dl>
          <ul className="legend">
            {result.communities.map((c, i) => (
              <li key={c[0]}>
                <span className="dot" style={{ background: communityColor(i) }} />
                Comunitatea {i + 1}
                <span className="muted"> ({c.length} noduri)</span>
              </li>
            ))}
          </ul>
          <label className="check">
            <input
              type="checkbox"
              checked={showBridges}
              onChange={(e) => onShowBridges(e.target.checked)}
            />
            <span>
              Evidentiaza nodurile-punte (Vc &ge; 3): <strong>{result.bridges.length}</strong>
            </span>
          </label>
          {showBridges && result.bridges.length > 0 && (
            <div className="chips">
              {result.bridges.map((v) => (
                <button key={v} type="button" className="chip" onClick={() => onSelect(v)}>
                  {v}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
