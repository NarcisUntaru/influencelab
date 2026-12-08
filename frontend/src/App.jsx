import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api/client.js';
import CommunityPanel from './components/CommunityPanel.jsx';
import GraphView from './components/GraphView.jsx';
import MetricsTable from './components/MetricsTable.jsx';
import NetworkPicker from './components/NetworkPicker.jsx';
import NodePanel from './components/NodePanel.jsx';
import SizeByPanel from './components/SizeByPanel.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import { indexMetrics, sizeFor } from './metrics.js';
import { communityColor } from './palette.js';

const DEFAULT_DATASET = 'karate';
const DEFAULT_COMMUNITIES = { algorithm: 'louvain', seed: 3, resolution: 1 };

// Creeaza reteaua pe server, apoi aduce nodurile si muchiile ei.
async function fetchNetwork(create) {
  const s = await create();
  const g = await api.getGraph(s.graph_id);
  return { s, g };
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
  const [tab, setTab] = useState('graph');
  const [loading, setLoading] = useState(true);
  const [commLoading, setCommLoading] = useState(false);
  const [error, setError] = useState(null);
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

  const index = useMemo(() => indexMetrics(metrics), [metrics]);

  const nodeStyles = useMemo(() => {
    if (!graph) return null;
    const def = index?.definitions.find((d) => d.key === sizeBy);
    return Object.fromEntries(
      graph.nodes.map((n) => [
        n.id,
        {
          size: index
            ? sizeFor(
                index.byNode[n.id]?.[sizeBy],
                index.ranges[sizeBy],
                def?.higher_is_more_influential ?? true,
              )
            : 20,
          color: communities ? communityColor(communities.membership[n.id]) : undefined,
          bridge: Boolean(showBridges && communities && communities.vc[n.id] >= 3),
        },
      ]),
    );
  }, [graph, index, sizeBy, communities, showBridges]);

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
            <div className="tab-pane" hidden={tab !== 'graph'}>
              <GraphView
                graph={graph}
                nodeStyles={nodeStyles}
                selected={selected}
                onSelect={setSelected}
              />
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
          onSelect={setSelected}
        />
      </main>
    </div>
  );
}
