import { useState } from 'react';
import { ATTACK_STRATEGIES, IM_METHODS } from '../experiments.js';
import { CardTitle } from './Help.jsx';

function Num({ label, value, onChange, min, max, step = '1' }) {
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
    </label>
  );
}

function Checks({ options, value, onChange }) {
  const toggle = (key) =>
    onChange(value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);
  return (
    <div className="checks">
      {options.map((o) => (
        <label key={o.key} className="check">
          <input type="checkbox" checked={value.includes(o.key)} onChange={() => toggle(o.key)} />
          <span className="dot" style={{ background: o.color }} />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  );
}

function RunButton({ state, label, disabled, onCancel }) {
  if (state?.loading) {
    const pct = Math.round((state.progress ?? 0) * 100);
    return (
      <div className="job">
        <div className="progress" role="progressbar" aria-valuenow={pct}>
          <div style={{ width: `${pct}%` }} />
        </div>
        <div className="job-row">
          <small className="hint">
            {state.message || 'Se calculeaza...'} {pct > 0 && `${pct}%`}
          </small>
          {onCancel && (
            <button type="button" className="link" onClick={onCancel}>
              Anuleaza
            </button>
          )}
        </div>
      </div>
    );
  }
  return (
    <button type="submit" className="primary" disabled={disabled}>
      {label}
    </button>
  );
}

const num = (v, d) => (v === '' || !Number.isFinite(Number(v)) ? d : Number(v));

export default function ExperimentsPanel({ jobs, onMaximize, onAttack, onCorrelation, onCancel }) {
  const [im, setIm] = useState({
    k: '4',
    p: '0.1',
    runs: '500',
    eval_runs: '1000',
    seed: '0',
    methods: IM_METHODS.map((m) => m.key),
  });
  const [atk, setAtk] = useState({
    steps: '15',
    random_runs: '20',
    seed: '0',
    strategies: ['betweenness', 'degree', 'degree_adaptive', 'pagerank', 'random'],
  });
  const [corr, setCorr] = useState({ runs: '500', seed: '1' });

  const submit = (fn) => (e) => {
    e.preventDefault();
    fn();
  };

  return (
    <>
      <section className="card">
        <CardTitle help="maximize">Maximizarea influentei</CardTitle>
        <p className="hint">
          Alege k seminte in modelul IC si compara metodele prin curba sigma(k) (Tema A, Fig. 4).
        </p>
        <form
          onSubmit={submit(() =>
            onMaximize({
              k: Math.round(num(im.k, 4)),
              p: num(im.p, 0.1),
              runs: Math.round(num(im.runs, 500)),
              eval_runs: Math.round(num(im.eval_runs, 1000)),
              seed: Math.round(num(im.seed, 0)),
              methods: im.methods,
            }),
          )}
        >
          <div className="row">
            <Num label="k" value={im.k} onChange={(v) => setIm({ ...im, k: v })} min="1" max="50" />
            <Num
              label="p (IC)"
              value={im.p}
              onChange={(v) => setIm({ ...im, p: v })}
              min="0.01"
              max="1"
              step="0.01"
            />
          </div>
          <div className="row">
            <Num
              label="Rulari Greedy"
              value={im.runs}
              onChange={(v) => setIm({ ...im, runs: v })}
              min="10"
            />
            <Num
              label="Rulari evaluare"
              value={im.eval_runs}
              onChange={(v) => setIm({ ...im, eval_runs: v })}
              min="10"
            />
            <Num label="Seed" value={im.seed} onChange={(v) => setIm({ ...im, seed: v })} min="0" />
          </div>
          <Checks
            options={IM_METHODS}
            value={im.methods}
            onChange={(methods) => setIm({ ...im, methods })}
          />
          <RunButton
            state={jobs.im}
            label="Compara metodele"
            disabled={im.methods.length === 0}
            onCancel={() => onCancel('im')}
          />
        </form>
      </section>

      <section className="card">
        <CardTitle help="attack">Atac si robustete</CardTitle>
        <p className="hint">
          Elimina succesiv nodurile cele mai importante si urmareste componenta gigant (Tema A, Fig.
          5).
        </p>
        <form
          onSubmit={submit(() =>
            onAttack({
              steps: Math.round(num(atk.steps, 15)),
              random_runs: Math.round(num(atk.random_runs, 20)),
              seed: Math.round(num(atk.seed, 0)),
              strategies: atk.strategies,
            }),
          )}
        >
          <div className="row">
            <Num
              label="Noduri eliminate"
              value={atk.steps}
              onChange={(v) => setAtk({ ...atk, steps: v })}
              min="1"
              max="1000"
            />
            <Num
              label="Rulari aleator"
              value={atk.random_runs}
              onChange={(v) => setAtk({ ...atk, random_runs: v })}
              min="1"
              max="100"
            />
            <Num
              label="Seed"
              value={atk.seed}
              onChange={(v) => setAtk({ ...atk, seed: v })}
              min="0"
            />
          </div>
          <Checks
            options={ATTACK_STRATEGIES}
            value={atk.strategies}
            onChange={(strategies) => setAtk({ ...atk, strategies })}
          />
          <RunButton
            state={jobs.attack}
            label="Simuleaza atacul"
            disabled={atk.strategies.length === 0}
          />
        </form>
      </section>

      <section className="card">
        <CardTitle help="kendall">Indicatori vs. raspandire</CardTitle>
        <p className="hint">
          Corelatia Kendall tau dintre fiecare indicator si influenta SIR simulata a nodului, la
          0.5, 1 si 1.5 x beta_c (Tema A, Fig. 3).
        </p>
        <form
          onSubmit={submit(() =>
            onCorrelation({
              runs: Math.round(num(corr.runs, 500)),
              seed: Math.round(num(corr.seed, 1)),
            }),
          )}
        >
          <div className="row">
            <Num
              label="Rulari SIR per nod"
              value={corr.runs}
              onChange={(v) => setCorr({ ...corr, runs: v })}
              min="10"
            />
            <Num
              label="Seed"
              value={corr.seed}
              onChange={(v) => setCorr({ ...corr, seed: v })}
              min="0"
            />
          </div>
          <RunButton
            state={jobs.corr}
            label="Calculeaza corelatiile"
            onCancel={() => onCancel('corr')}
          />
        </form>
      </section>
    </>
  );
}
