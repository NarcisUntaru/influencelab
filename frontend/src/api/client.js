// Client minimal pentru API-ul InfluenceLab. Erorile poarta mesajul "detail" de la server.

const BASE = import.meta.env.VITE_API_BASE || '';

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, options);
  } catch {
    throw new Error('Serverul nu raspunde. Verifica daca backend-ul ruleaza.');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = body?.detail;
    const msg = typeof detail === 'string' ? detail : `Eroare ${res.status}`;
    throw new Error(msg);
  }
  return body;
}

export const api = {
  listDatasets: () => request('/api/datasets'),
  loadDataset: (dataset) =>
    request('/api/graphs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataset }),
    }),
  uploadCsv: (file) => {
    const form = new FormData();
    form.append('file', file);
    return request('/api/graphs/upload', { method: 'POST', body: form });
  },
  getGraph: (id) => request(`/api/graphs/${id}`),
  getMetrics: (id) => request(`/api/graphs/${id}/metrics`),
  simulate: (id, params) =>
    request(`/api/graphs/${id}/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    }),
  detectCommunities: (id, params) =>
    request(`/api/graphs/${id}/communities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    }),
};
