import {
  Bar,
  BarChart,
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
import { downloadJson } from '../download.js';
import { ATTACK_STRATEGIES, BETA_RAMP, IM_METHODS, RANDOM_COLOR, byKey } from '../experiments.js';
import { fmt } from '../format.js';
import { CardTitle } from './Help.jsx';

// Textul legendei ramane in culoarea textului; marcajul colorat poarta identitatea seriei.
const legendText = (value) => <span style={{ color: '#191919' }}>{value}</span>;

const IM = byKey(IM_METHODS);
const ATK = byKey(ATTACK_STRATEGIES);
const AXIS = { fontSize: 11, fill: '#666666' };

// Legenda in ordinea seriilor (Recharts le sorteaza implicit alfabetic).
const sortBy = (keys) => (item) => keys.indexOf(item.dataKey);

function Card({ title, subtitle, help, onExport, children }) {
  return (
    <section className="card exp-card">
      <div className="card-head">
        <div>
          <CardTitle help={help}>{title}</CardTitle>
          {subtitle && <p className="muted small">{subtitle}</p>}
        </div>
        {onExport && (
          <button type="button" onClick={onExport}>
            Export JSON
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function SeedList({ nodes, max = 8 }) {
  const head = nodes.slice(0, max).join(', ');
  return (
    <span title={nodes.join(', ')}>
      {head}
      {nodes.length > max ? ` +${nodes.length - max}` : ''}
    </span>
  );
}

function MaximizeCard({ result, fileBase, onShow, active }) {
  const rows = Array.from({ length: result.k }, (_, i) => {
    const row = { k: i + 1 };
    result.methods.forEach((m) => {
      row[m.key] = m.sigma[i];
    });
    return row;
  });
  return (
    <Card
      title="Maximizarea influentei - sigma(k)"
      help="maximize"
      subtitle={`IC cu p = ${result.p}; ${result.runs} rulari pentru Greedy, ${result.eval_runs} pentru evaluare; seed ${result.seed}`}
      onExport={() => downloadJson(`${fileBase}-maximizare.json`, result)}
    >
      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 20, bottom: 18, left: 4 }}>
            <CartesianGrid stroke="#e3e6eb" vertical={false} />
            <XAxis
              dataKey="k"
              tick={AXIS}
              label={{
                value: 'k (numarul de seminte)',
                position: 'insideBottom',
                offset: -8,
                ...AXIS,
              }}
            />
            <YAxis
              tick={AXIS}
              width={44}
              label={{ value: 'noduri activate', angle: -90, position: 'insideLeft', ...AXIS }}
            />
            <Tooltip
              formatter={(v) => fmt(v, 2)}
              labelFormatter={(k) => `k = ${k}`}
              contentStyle={{ fontSize: 12 }}
            />
            <Legend
              formatter={legendText}
              wrapperStyle={{ fontSize: 11, paddingTop: 12 }}
              itemSorter={sortBy(result.methods.map((m) => m.key))}
            />
            {result.methods.map((m) => (
              <Line
                key={m.key}
                dataKey={m.key}
                name={IM[m.key]?.label ?? m.label}
                stroke={IM[m.key]?.color ?? RANDOM_COLOR}
                strokeWidth={2}
                strokeDasharray={IM[m.key]?.dashed ? '6 4' : undefined}
                dot={{ r: 4, strokeWidth: 2, fill: '#ffffff' }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <table className="exp-table">
        <thead>
          <tr>
            <th>Metoda</th>
            <th>Seminte (in ordinea alegerii)</th>
            <th>sigma(k = {result.k})</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {result.methods.map((m) => (
            <tr key={m.key} className={active === m.key ? 'selected' : ''}>
              <td>
                <span className="dot" style={{ background: IM[m.key]?.color }} />
                {IM[m.key]?.label ?? m.label}
              </td>
              <td>
                {m.seeds.length ? <SeedList nodes={m.seeds} /> : <em>medie pe seturi aleatoare</em>}
              </td>
              <td className="num">{fmt(m.sigma[m.sigma.length - 1], 2)}</td>
              <td>
                {m.seeds.length > 0 && (
                  <button type="button" className="link" onClick={() => onShow(m)}>
                    Pe graf
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function AttackCard({ result, fileBase, onShow, active }) {
  const rows = Array.from({ length: result.steps + 1 }, (_, q) => {
    const row = { q };
    result.strategies.forEach((s) => {
      row[s.key] = s.curve[q] * 100;
    });
    return row;
  });
  const sorted = [...result.strategies].sort((a, b) => a.area - b.area);
  return (
    <Card
      title="Atac si robustete - componenta gigant"
      help="attack"
      subtitle={`n = ${result.n}; ${result.steps} noduri eliminate; aleator: medie pe ${result.random_runs} rulari`}
      onExport={() => downloadJson(`${fileBase}-robustete.json`, result)}
    >
      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 20, bottom: 18, left: 4 }}>
            <CartesianGrid stroke="#e3e6eb" vertical={false} />
            <XAxis
              dataKey="q"
              tick={AXIS}
              label={{ value: 'noduri eliminate', position: 'insideBottom', offset: -8, ...AXIS }}
            />
            <YAxis
              tick={AXIS}
              width={44}
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
              label={{ value: 'componenta gigant', angle: -90, position: 'insideLeft', ...AXIS }}
            />
            <Tooltip
              formatter={(v) => `${v.toFixed(1)}%`}
              labelFormatter={(q) => `${q} noduri eliminate`}
              contentStyle={{ fontSize: 12 }}
            />
            <Legend
              formatter={legendText}
              wrapperStyle={{ fontSize: 11, paddingTop: 12 }}
              itemSorter={sortBy(result.strategies.map((s) => s.key))}
            />
            {result.strategies.map((s) => (
              <Line
                key={s.key}
                dataKey={s.key}
                name={ATK[s.key]?.label ?? s.label}
                stroke={ATK[s.key]?.color ?? RANDOM_COLOR}
                strokeWidth={2}
                strokeDasharray={ATK[s.key]?.dashed ? '6 4' : undefined}
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <table className="exp-table">
        <thead>
          <tr>
            <th>Strategie</th>
            <th title="Media fractiei din componenta gigant pe parcursul atacului; mai mica = atac mai eficient">
              Aria sub curba
            </th>
            <th>Dupa {result.steps} eliminari</th>
            <th>Primele noduri eliminate</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {sorted.map((s) => (
            <tr key={s.key} className={active === s.key ? 'selected' : ''}>
              <td>
                <span className="dot" style={{ background: ATK[s.key]?.color ?? RANDOM_COLOR }} />
                {ATK[s.key]?.label ?? s.label}
              </td>
              <td className="num">{fmt(s.area)}</td>
              <td className="num">{(s.curve[s.curve.length - 1] * 100).toFixed(1)}%</td>
              <td>{s.order.length ? <SeedList nodes={s.order} max={6} /> : <em>aleator</em>}</td>
              <td>
                {s.order.length > 0 && (
                  <button type="button" className="link" onClick={() => onShow(s)}>
                    Pe graf
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function CorrelationCard({ result, fileBase }) {
  const labels = result.factors.map((f) => (f === 1 ? 'beta = beta_c' : `beta = ${f} x beta_c`));
  const rows = [...result.rows]
    .sort((a, b) => (b.tau[1] ?? -2) - (a.tau[1] ?? -2))
    .map((r) => ({ label: r.label, b0: r.tau[0], b1: r.tau[1], b2: r.tau[2] }));
  const lowest = Math.min(0, ...rows.flatMap((r) => [r.b0, r.b1, r.b2]).filter((v) => v !== null));
  const min = Math.floor(lowest * 5) / 5; // multiplu de 0.2
  const ticks = [];
  for (let t = min; t <= 1.0001; t += 0.2) ticks.push(Number(t.toFixed(1)));
  return (
    <Card
      title="Cat de bine prezic indicatorii raspandirea?"
      help="kendall"
      subtitle={`Kendall tau intre indicator si influenta SIR (sursa unica, gamma = 1); beta_c = ${fmt(result.beta_c)}; ${result.runs} rulari per nod; seed ${result.seed}`}
      onExport={() => downloadJson(`${fileBase}-kendall.json`, result)}
    >
      <div className="chart-box tall" style={{ height: 40 + rows.length * 34 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ top: 4, right: 20, bottom: 18, left: 8 }}
            barGap={2}
            barCategoryGap={6}
          >
            <CartesianGrid stroke="#e3e6eb" horizontal={false} />
            <XAxis
              type="number"
              domain={[min, 1]}
              ticks={ticks}
              tick={AXIS}
              label={{ value: 'Kendall tau', position: 'insideBottom', offset: -8, ...AXIS }}
            />
            <YAxis type="category" dataKey="label" tick={AXIS} width={190} />
            <Tooltip
              formatter={(v) => (v === null ? '-' : v.toFixed(3))}
              contentStyle={{ fontSize: 12 }}
            />
            <Legend
              formatter={legendText}
              wrapperStyle={{ fontSize: 11, paddingTop: 12 }}
              itemSorter={sortBy(['b0', 'b1', 'b2'])}
            />
            <ReferenceLine x={0} stroke="#666666" />
            {['b0', 'b1', 'b2'].map((k, i) => (
              <Bar
                key={k}
                dataKey={k}
                name={labels[i]}
                fill={BETA_RAMP[i]}
                radius={[0, 3, 3, 0]}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export default function ExperimentsView({
  results,
  fileBase,
  highlight,
  onShowSeeds,
  onShowAttack,
}) {
  const { im, attack, corr } = results;
  if (!im && !attack && !corr) {
    return (
      <div className="graph-empty">
        Ruleaza un experiment din panoul din stanga (modul Experimente).
      </div>
    );
  }
  return (
    <div className="exp-wrap">
      {im && (
        <MaximizeCard
          result={im}
          fileBase={fileBase}
          onShow={onShowSeeds}
          active={highlight?.type === 'seeds' ? highlight.key : null}
        />
      )}
      {attack && (
        <AttackCard
          result={attack}
          fileBase={fileBase}
          onShow={onShowAttack}
          active={highlight?.type === 'attack' ? highlight.key : null}
        />
      )}
      {corr && <CorrelationCard result={corr} fileBase={fileBase} />}
    </div>
  );
}
