import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { STATE_COLORS, STATE_LABELS } from '../simulation.js';

// Textul legendei ramane in culoarea textului; marcajul colorat poarta identitatea seriei.
const legendText = (value) => <span style={{ color: '#191919' }}>{value}</span>;

const SPEEDS = [
  { label: '0.5x', ms: 1200 },
  { label: '1x', ms: 600 },
  { label: '2x', ms: 300 },
  { label: '4x', ms: 150 },
];

// Seriile afisate: pentru SIR, S/I/R; pentru IC, totalul activatilor si noii activati.
function seriesFor(model) {
  const c = STATE_COLORS[model];
  if (model === 'SIR') {
    return [
      { key: 'S', label: STATE_LABELS.SIR.S, color: '#8a96a8' },
      { key: 'I', label: STATE_LABELS.SIR.I, color: c.I },
      { key: 'R', label: STATE_LABELS.SIR.R, color: c.R },
    ];
  }
  return [
    { key: 'A', label: 'Activati (cumulat)', color: c.R },
    { key: 'I', label: 'Activati la pasul t', color: c.I },
  ];
}

function rowsFor(result, pinned) {
  const { mean, run, model } = result;
  const len = Math.max(mean.S.length, run.counts.length, pinned ? pinned.values.length : 0);
  const rows = [];
  for (let t = 0; t < len; t += 1) {
    const m = Math.min(t, mean.S.length - 1);
    const c = run.counts[Math.min(t, run.counts.length - 1)];
    const row = {
      t,
      S: mean.S[m],
      I: mean.I[m],
      R: mean.R[m],
      A: mean.I[m] + mean.R[m],
      runI: c[1],
      runA: model === 'SIR' ? c[1] : c[1] + c[2],
    };
    if (pinned) row.pinned = pinned.values[Math.min(t, pinned.values.length - 1)];
    rows.push(row);
  }
  return rows;
}

export default function SimulationView({ result, pinned, t, onT }) {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const steps = result.run.steps;

  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => {
      if (tRef.current >= steps) setPlaying(false);
      else onT(tRef.current + 1);
    }, SPEEDS[speed].ms);
    return () => clearInterval(id);
  }, [playing, speed, steps, onT]);

  const rows = useMemo(() => rowsFor(result, pinned), [result, pinned]);
  const series = seriesFor(result.model);
  const runLabel =
    result.model === 'SIR' ? 'Infectati - rularea animata' : 'Activati - rularea animata';

  const toggle = () => {
    if (!playing && t >= steps) onT(0);
    setPlaying((p) => !p);
  };

  return (
    <div className="sim-view">
      <div className="player">
        <button type="button" onClick={() => onT(0)} title="La inceput" aria-label="La inceput">
          &#x23EE;
        </button>
        <button
          type="button"
          onClick={() => onT(Math.max(0, t - 1))}
          title="Pasul anterior"
          aria-label="Pasul anterior"
        >
          &#x23F4;
        </button>
        <button type="button" className="play" onClick={toggle}>
          {playing ? 'Pauza' : 'Porneste'}
        </button>
        <button
          type="button"
          onClick={() => onT(Math.min(steps, t + 1))}
          title="Pasul urmator"
          aria-label="Pasul urmator"
        >
          &#x23F5;
        </button>
        <input
          type="range"
          min="0"
          max={steps}
          value={t}
          onChange={(e) => {
            setPlaying(false);
            onT(Number(e.target.value));
          }}
          aria-label="Pasul de timp"
        />
        <span className="step">
          t = {t} / {steps}
        </span>
        <select
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          aria-label="Viteza"
        >
          {SPEEDS.map((s, i) => (
            <option key={s.label} value={i}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="#e3e6eb" vertical={false} />
            <XAxis dataKey="t" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} width={40} />
            <Tooltip
              formatter={(v) => (typeof v === 'number' ? v.toFixed(2) : v)}
              labelFormatter={(l) => `Pasul ${l}`}
            />
            <Legend
              formatter={legendText}
              wrapperStyle={{ fontSize: 11 }}
              itemSorter={(item) =>
                [...series.map((x) => x.key), 'runI', 'runA', 'pinned'].indexOf(item.dataKey)
              }
            />
            {series.map((s) => (
              <Line
                key={s.key}
                dataKey={s.key}
                name={`${s.label} - medie`}
                stroke={s.color}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            ))}
            <Line
              dataKey={result.model === 'SIR' ? 'runI' : 'runA'}
              name={runLabel}
              stroke="#191919"
              strokeWidth={1}
              strokeDasharray="4 3"
              dot={false}
              isAnimationActive={false}
            />
            {pinned && (
              <Line
                dataKey="pinned"
                name={`Comparatie: ${pinned.label}`}
                stroke="#6a4ce2"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
                isAnimationActive={false}
              />
            )}
            <ReferenceLine x={t} stroke="#191919" strokeOpacity={0.4} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
