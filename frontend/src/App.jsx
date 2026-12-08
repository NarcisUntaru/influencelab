import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client.js';
import GraphView from './components/GraphView.jsx';
import NetworkPicker from './components/NetworkPicker.jsx';
import NodePanel from './components/NodePanel.jsx';
import StatsPanel from './components/StatsPanel.jsx';

const DEFAULT_DATASET = 'karate';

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
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const show = useCallback(({ s, g }) => {
    setSummary(s);
    setGraph(g);
    setSelected(null);
  }, []);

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
        </aside>

        <GraphView graph={graph} selected={selected} onSelect={setSelected} />

        <NodePanel graph={graph} nodeId={selected} onSelect={setSelected} />
      </main>
    </div>
  );
}
