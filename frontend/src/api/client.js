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

const post = (path, body) =>
  request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

// Porneste un job si il interogeaza pana se termina; onProgress primeste starea curenta.
export async function runJob(start, onProgress, { interval = 400, signal } = {}) {
  const { job_id: jobId } = await start();
  onProgress?.({ id: jobId, status: 'pending', progress: 0 });
  for (;;) {
    await new Promise((r) => setTimeout(r, interval));
    if (signal?.aborted) {
      await request(`/api/jobs/${jobId}`, { method: 'DELETE' }).catch(() => {});
      throw new Error('Calcul anulat.');
    }
    const job = await request(`/api/jobs/${jobId}`);
    onProgress?.(job);
    if (job.status === 'done') return job.result;
    if (job.status === 'error') throw new Error(job.error || 'Eroare la calcul.');
    if (job.status === 'cancelled') throw new Error('Calcul anulat.');
  }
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
  maximize: (id, params) => post(`/api/graphs/${id}/maximize`, params),
  attack: (id, params) => post(`/api/graphs/${id}/attack`, params),
  correlation: (id, params) => post(`/api/graphs/${id}/correlation`, params),
  getJob: (jobId) => request(`/api/jobs/${jobId}`),
  cancelJob: (jobId) => request(`/api/jobs/${jobId}`, { method: 'DELETE' }),
  detectCommunities: (id, params) =>
    request(`/api/graphs/${id}/communities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    }),
};
