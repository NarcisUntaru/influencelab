import { useRef } from 'react';

export default function NetworkPicker({ datasets, current, loading, onDataset, onUpload }) {
  const fileRef = useRef(null);

  return (
    <section className="card">
      <h2>Retea</h2>
      <label className="field">
        <span>Set de date inclus</span>
        <select
          value={current?.startsWith('dataset:') ? current.slice(8) : ''}
          onChange={(e) => e.target.value && onDataset(e.target.value)}
          disabled={loading}
        >
          <option value="" disabled>
            Alege...
          </option>
          {datasets.map((d) => (
            <option key={d.id} value={d.id} title={d.description}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      <div className="field">
        <span>sau incarca un CSV cu muchii</span>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.txt,.tsv,text/csv"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUpload(file);
            e.target.value = '';
          }}
        />
        <button type="button" disabled={loading} onClick={() => fileRef.current?.click()}>
          Incarca fisier...
        </button>
        <small className="hint">Format: source,target[,weight] - maxim 5.000 de noduri</small>
      </div>
    </section>
  );
}
