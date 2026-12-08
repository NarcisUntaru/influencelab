import { useRef } from 'react';
import { CardTitle } from './Help.jsx';
import { downloadBlob } from '../download.js';

// Un exemplu mic, cu antet si ponderi, pe care utilizatorul il poate descarca si modifica.
const SAMPLE = `source,target,weight\nAna,Bogdan,1\nAna,Cristina,2\nBogdan,Cristina,1\nCristina,Dan,1\nDan,Elena,3\nDan,Florin,1\nElena,Florin,1\n`;

export default function NetworkPicker({ datasets, current, loading, onDataset, onUpload }) {
  const fileRef = useRef(null);

  return (
    <section className="card">
      <CardTitle help="network">Retea</CardTitle>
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
        <small className="hint">
          Format: source,target[,weight], cate o muchie pe linie (separator virgula, punct si
          virgula sau tab). Muchiile sunt neorientate. Maxim 5.000 de noduri.{' '}
          <button
            type="button"
            className="link small"
            onClick={() =>
              downloadBlob('exemplu-retea.csv', new Blob([SAMPLE], { type: 'text/csv' }))
            }
          >
            Descarca un exemplu
          </button>
        </small>
      </div>
    </section>
  );
}
