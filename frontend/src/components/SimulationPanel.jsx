import { useState } from 'react';
import { fmt } from '../format.js';
import { CardTitle } from './Help.jsx';
import { topK } from '../simulation.js';

function NumberField({ label, value, onChange, min, max, step, hint }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <small className="hint">{hint}</small>}
    </label>
  );
}

export default function SimulationPanel({
  params,
  onParams,
  seeds,
  onSeeds,
  index,
  betaC,
  result,
  loading,
  onRun,
  colorMode,
  onColorMode,
  pinned,
  onPin,
  onSelect,
  onExport,
}) {
  const [topKey, setTopKey] = useState('degree');
  const [k, setK] = useState(3);
  const set = (key) => (v) => onParams({ ...params, [key]: v });
  const sir = params.model === 'SIR';

  const run = (e) => {
    e.preventDefault();
    onRun();
  };

  return (
    <>
      <section className="card">
        <CardTitle help="simulation">Model</CardTitle>
        <form onSubmit={run}>
          <div className="segmented" role="radiogroup">
            {['SIR', 'IC'].map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={params.model === m}
                className={params.model === m ? 'active' : ''}
                onClick={() => set('model')(m)}
              >
                {m === 'SIR' ? 'SIR (epidemic)' : 'IC (cascada)'}
              </button>
            ))}
          </div>
          {sir ? (
            <div className="row">
              <NumberField
                label="beta (transmitere)"
                value={params.beta}
                onChange={set('beta')}
                min="0"
                max="1"
                step="0.01"
              />
              <NumberField
                label="gamma (recuperare)"
                value={params.gamma}
                onChange={set('gamma')}
                min="0"
                max="1"
                step="0.01"
              />
            </div>
          ) : (
            <NumberField
              label="p (probabilitatea de activare)"
              value={params.p}
              onChange={set('p')}
              min="0"
              max="1"
              step="0.01"
            />
          )}
          {sir && betaC !== null && (
            <p className="hint" title="beta_c = <k> / (<k^2> - <k>)">
              Prag epidemic beta_c &asymp; {fmt(betaC)}{' '}
              <button type="button" className="link" onClick={() => set('beta')(betaC.toFixed(3))}>
                foloseste
              </button>
            </p>
          )}
          <div className="row">
            <NumberField
              label="Rulari Monte Carlo"
              value={params.runs}
              onChange={set('runs')}
              min="1"
              max="2000"
              step="1"
            />
            <NumberField label="Seed" value={params.seed} onChange={set('seed')} min="0" step="1" />
          </div>
          <button type="submit" className="primary" disabled={loading || seeds.length === 0}>
            {loading ? 'Se simuleaza...' : 'Ruleaza simularea'}
          </button>
        </form>
      </section>

      <section className="card">
        <div className="card-head">
          <CardTitle help="seeds">Noduri de start ({seeds.length})</CardTitle>
          {seeds.length > 0 && (
            <button type="button" className="link" onClick={() => onSeeds([])}>
              Sterge tot
            </button>
          )}
        </div>
        <p className="hint">Click pe noduri in graf pentru a le adauga sau scoate.</p>
        <div className="chips">
          {seeds.map((v) => (
            <span key={v} className="chip seed-chip">
              <button type="button" className="link" onClick={() => onSelect(v)}>
                {v}
              </button>
              <button
                type="button"
                className="link remove"
                aria-label={`Scoate nodul ${v}`}
                onClick={() => onSeeds(seeds.filter((s) => s !== v))}
              >
                &times;
              </button>
            </span>
          ))}
        </div>
        {index && (
          <div className="topk">
            <span className="hint">sau primele</span>
            <input
              type="number"
              min="1"
              max="100"
              value={k}
              onChange={(e) => setK(e.target.value)}
              aria-label="k"
            />
            <span className="hint">dupa</span>
            <select value={topKey} onChange={(e) => setTopKey(e.target.value)}>
              {index.definitions.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onSeeds(topK(index, topKey, Math.max(1, Number(k) || 1)))}
            >
              Alege
            </button>
          </div>
        )}
      </section>

      {result && (
        <section className="card">
          <CardTitle help="simResult">Rezultat</CardTitle>
          <dl className="kv">
            <div>
              <dt>{sir ? 'Infectati in total' : 'Activati in total'}</dt>
              <dd>
                {fmt(result.final_mean, 2)} &plusmn; {fmt(result.final_std, 2)}
              </dd>
            </div>
            <div>
              <dt>Fractie din retea</dt>
              <dd>{(result.final_fraction * 100).toFixed(1)}%</dd>
            </div>
            <div>
              <dt>Rularea animata</dt>
              <dd>
                {result.run.final_size} noduri, {result.run.steps} pasi
              </dd>
            </div>
            <div>
              <dt>Rulari Monte Carlo</dt>
              <dd>{result.runs}</dd>
            </div>
          </dl>
          <label className="field">
            <span>Colorarea nodurilor</span>
            <select value={colorMode} onChange={(e) => onColorMode(e.target.value)}>
              <option value="state">Starea la pasul t</option>
              <option value="probability">Probabilitatea de a fi atins (MC)</option>
            </select>
          </label>
          <div className="btn-row">
            <button type="button" onClick={onExport}>
              Export JSON
            </button>
          </div>
          <button type="button" onClick={() => onPin()}>
            {pinned ? 'Inlocuieste curba de comparatie' : 'Fixeaza pentru comparatie'}
          </button>
          {pinned && (
            <p className="hint">
              Comparatie: {pinned.label}{' '}
              <button type="button" className="link" onClick={() => onPin(null)}>
                elimina
              </button>
            </p>
          )}
        </section>
      )}
    </>
  );
}
