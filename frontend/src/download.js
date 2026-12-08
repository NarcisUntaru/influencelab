// Descarcarea fisierelor generate in browser (CSV, JSON, PNG).

export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadJson(filename, data) {
  downloadBlob(filename, new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
}

function csvCell(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function downloadCsv(filename, header, rows) {
  const lines = [header, ...rows].map((r) => r.map(csvCell).join(','));
  downloadBlob(filename, new Blob([`${lines.join('\n')}\n`], { type: 'text/csv' }));
}

// Nume de fisier sigur, derivat din numele retelei.
export function slug(name) {
  return (
    (name || 'retea')
      .toLowerCase()
      .replace(/\.[a-z]+$/, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'retea'
  );
}
