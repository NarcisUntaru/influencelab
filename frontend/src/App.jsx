import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api/client.js';
import CommunityPanel from './components/CommunityPanel.jsx';
import GraphView from './components/GraphView.jsx';
import MetricsTable from './components/MetricsTable.jsx';
import NetworkPicker from './components/NetworkPicker.jsx';
import NodePanel from './components/NodePanel.jsx';
import SimulationPanel from './components/SimulationPanel.jsx';
import SimulationView from './components/SimulationView.jsx';
import SizeByPanel from './components/SizeByPanel.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import { indexMetrics, sizeFor } from './metrics.js';
import { communityColor } from './palette.js';
import {
  STATE_COLORS,
  STATE_LABELS,
  epidemicThreshold,
  probabilityColor,
  stateAt,
} from './simulation.js';

const DEFAULT_DATASET = 'karate';
const DEFAULT_COMMUNITIES = { algorithm: 'louvain', seed: 3, resolution: 1 };
const DEFAULT_SIM = { model: 'SIR', beta: '0.2', gamma: '0.3', p: '0.1', runs: '200', seed: '0' };
const MAX_STEPS = 100;

// Creeaza reteaua pe server, apoi aduce nodurile si muchiile ei.
async function fetchNetwork(create) {
  const s = await create();
  const g = await api.getGraph(s.graph_id);
  return { s, g };
}

function seedsLabel(seeds) {
  const head = seeds.slice(0, 3).join(', ');
  return seeds.length > 3 ? `${head} +${seeds.length - 3}` : head;
}

export default function App() {
  const [datasets, setDatasets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [graph, setGraph] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [communities, setCommunities] = useState(null);
  const [selected, setSelected] = useState(null);
  const [sizeBy, setSizeBy] = useState('degree');
  const [showBridges, setShowBridges] = useState(true);
  const [mode, setMode] = useState('analysis');
  const [tab, setTab] = useState('graph');
  const [loading, setLoading] = useState(true);
  const [commLoading, setCommLoading] = useState(false);
  const [error, setError] = useState(null);

  const [simParams, setSimParams] = useState(DEFAULT_SIM);
  const [seeds, setSeeds] = useState([]);
  const [simResult, setSimResult] = useState(null);
  const [simLoading, setSimLoading] = useState(false);
  const [simT, setSimT] = useState(0);
  const [colorMode, setColorMode] = useState('state');
  const [pinned, setPinned] = useState(null);

  const currentId = useRef(null);

  const runCommunities = useCallback((graphId, params) => {
    setCommLoading(true);
    api
      .detectCommunities(graphId, params)
      .then((r) => currentId.current === graphId && setCommunities(r))
      .catch((e) => setError(e.message))
      .finally(() => setCommLoading(false));
  }, []);

  const show = useCallback(
    ({ s, g }) => {
      currentId.current = s.graph_id;
      setSummary(s);
      setGraph(g);
      setSelected(null);
      setMetrics(null);
      setCommunities(null);
      setSeeds([]);
      setSimResult(null);
      setPinned(null);
      setSimT(0);
      api
        .getMetrics(s.graph_id)
        .then((m) => currentId.current === s.graph_id && setMetrics(m))
        .catch((e) => setError(e.message));
      runCommunities(s.graph_id, DEFAULT_COMMUNITIES);
    },
    [runCommunities],
  );

  const open = useCallback(
    (create) => {
      setLoading(true);
      setError(null);
      fetchNetwork(create)
        .then(show)
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    },
    [show],
  );

  useEffect(() => {
    api
      .listDatasets()
      .then(setDatasets)
      .catch((e) => setError(e.message));
    fetchNetwork(() => api.loadDataset(DEFAULT_DATASET))
      .then(show)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [show]);

  const changeSeeds = useCallback((next) => {
    setSeeds(next);
    setSimResult(null);
    setSimT(0);
  }, []);

  const onNodeClick = useCallback(
    (id) => {
      setSelected(id);
      if (mode === 'simulation' && id !== null) {
        changeSeeds(seeds.includes(id) ? seeds.filter((s) => s !== id) : [...seeds, id]);
      }
    },
    [mode, seeds, changeSeeds],
  );

  const runSimulation = () => {
    const graphId = summary.graph_id;
    const num = (v, fallback) => (Number.isFinite(Number(v)) && v !== '' ? Number(v) : fallback);
    setSimLoading(true);
    setError(null);
    api
      .simulate(graphId, {
        model: simParams.model,
        seeds,
        beta: num(simParams.beta, 0.1),
        gamma: num(simParams.gamma, 1),
        p: num(simParams.p, 0.1),
        runs: Math.round(num(simParams.runs, 200)),
        max_steps: MAX_STEPS,
        seed: Math.round(num(simParams.seed, 0)),
      })
      .then((r) => {
        if (currentId.current !== graphId) return;
        setSimResult(r);
        setSimT(0);
        setTab('graph');
      })
      .catch((e) => setError(e.message))
      .finally(() => setSimLoading(false));
  };

  const pin = (arg) => {
    if (arg === null || !simResult) {
      setPinned(null);
      return;
    }
    const { model, mean, seeds: s } = simResult;
    const values = model === 'SIR' ? mean.I : mean.I.map((v, i) => v + mean.R[i]);
    const what = model === 'SIR' ? 'infectati' : 'activati';
    setPinned({ label: `${model} din ${seedsLabel(s)} (${what})`, values });
  };

  const index = useMemo(() => indexMetrics(metrics), [metrics]);
  const betaC = useMemo(() => epidemicThreshold(graph), [graph]);
  const simulating = mode === 'simulation';

  const nodeStyles = useMemo(() => {
    if (!graph) return null;
    const def = index?.definitions.find((d) => d.key === sizeBy);
    const seedSet = new Set(seeds);
    return Object.fromEntries(
      graph.nodes.map((n) => {
        const size = index
          ? sizeFor(
              index.byNode[n.id]?.[sizeBy],
              index.ranges[sizeBy],
              def?.higher_is_more_influential ?? true,
            )
          : 20;
        if (simulating) {
          let color = STATE_COLORS.SIR.S;
          if (simResult && colorMode === 'probability') {
            color = probabilityColor(simResult.node_probability[n.id]);
          } else if (simResult) {
            color = STATE_COLORS[simResult.model][stateAt(simResult.run, n.id, simT)];
          }
          return [n.id, { size, color, seed: seedSet.has(n.id) }];
        }
        return [
          n.id,
          {
            size,
            color: communities ? communityColor(communities.membership[n.id]) : undefined,
            bridge: Boolean(showBridges && communities && communities.vc[n.id] >= 3),
          },
        ];
      }),
    );
  }, [
    graph,
    index,
    sizeBy,
    communities,
    showBridges,
    simulating,
    seeds,
    simResult,
    colorMode,
    simT,
  ]);

  const legendModel = simResult?.model ?? simParams.model;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true" />
          <strong>InfluenceLab</strong>
          <span className="muted">Comunitati si influenta in retele sociale</span>
        </div>
        {loading && <span className="status">Se incarca...</span>}
      </header>

      {error && (
        <div className="error" role="alert">
          {error}
          <button type="button" className="link" onClick={() => setError(null)}>
            Inchide
          </button>
        </div>
      )}

      <main className="layout">
        <aside className="side left">
          <div className="segmented mode" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!simulating}
              className={!simulating ? 'active' : ''}
              onClick={() => setMode('analysis')}
            >
              Analiza
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={simulating}
              className={simulating ? 'active' : ''}
              onClick={() => {
                setMode('simulation');
                setTab('graph');
              }}
            >
              Simulare
            </button>
          </div>

          {!simulating && (
            <>
              <NetworkPicker
                datasets={datasets}
                current={summary?.source}
                loading={loading}
                onDataset={(id) => open(() => api.loadDataset(id))}
                onUpload={(file) => open(() => api.uploadCsv(file))}
              />
              <StatsPanel summary={summary} />
              <SizeByPanel definitions={index?.definitions} value={sizeBy} onChange={setSizeBy} />
              {summary && (
                <CommunityPanel
                  key={summary.graph_id}
                  result={communities}
                  loading={commLoading}
                  onRun={(params) => runCommunities(summary.graph_id, params)}
                  showBridges={showBridges}
                  onShowBridges={setShowBridges}
                  onSelect={setSelected}
                />
              )}
            </>
          )}

          {simulating && summary && (
            <SimulationPanel
              params={simParams}
              onParams={setSimParams}
              seeds={seeds}
              onSeeds={changeSeeds}
              index={index}
              betaC={betaC}
              result={simResult}
              loading={simLoading}
              onRun={runSimulation}
              colorMode={colorMode}
              onColorMode={setColorMode}
              pinned={pinned}
              onPin={pin}
              onSelect={setSelected}
            />
          )}
        </aside>

        <section className="center">
          <nav className="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'graph'}
              className={tab === 'graph' ? 'active' : ''}
              onClick={() => setTab('graph')}
            >
              Graf
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'table'}
              className={tab === 'table' ? 'active' : ''}
              onClick={() => setTab('table')}
            >
              Indicatori
            </button>
          </nav>
          <div className="tab-body">
            <div className="tab-pane column" hidden={tab !== 'graph'}>
              <div className="graph-area">
                <GraphView
                  graph={graph}
                  nodeStyles={nodeStyles}
                  selected={selected}
                  onSelect={onNodeClick}
                />
                {simulating && (
                  <ul className="sim-legend">
                    {(colorMode === 'probability' && simResult ? [] : ['S', 'I', 'R']).map((st) => (
                      <li key={st}>
                        <span
                          className="dot"
                          style={{ background: STATE_COLORS[legendModel][st] }}
                        />
                        {STATE_LABELS[legendModel][st]}
                      </li>
                    ))}
                    {colorMode === 'probability' && simResult && (
                      <li>
                        <span className="ramp" /> probabilitatea de a fi atins: 0 &rarr; 1
                      </li>
                    )}
                    <li>
                      <span className="dot seed-dot" /> nod de start
                    </li>
                  </ul>
                )}
              </div>
              {simulating &&
                (simResult ? (
                  <SimulationView result={simResult} pinned={pinned} t={simT} onT={setSimT} />
                ) : (
                  <div className="sim-view sim-empty">
                    {simLoading
                      ? 'Se simuleaza...'
                      : seeds.length === 0
                        ? 'Alege nodurile de start (click pe graf sau top-k), apoi ruleaza simularea.'
                        : 'Apasa "Ruleaza simularea" pentru animatie si curbele medii.'}
                  </div>
                ))}
            </div>
            {tab === 'table' && (
              <MetricsTable
                index={index}
                communities={communities}
                selected={selected}
                onSelect={setSelected}
              />
            )}
          </div>
        </section>

        <NodePanel
          graph={graph}
          nodeId={selected}
          index={index}
          communities={communities}
          simulation={simulating ? simResult : null}
          onSelect={setSelected}
        />
      </main>
    </div>
  );
}
