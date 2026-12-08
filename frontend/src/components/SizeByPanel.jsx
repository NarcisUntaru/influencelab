export default function SizeByPanel({ definitions, value, onChange }) {
  if (!definitions) return null;
  const current = definitions.find((d) => d.key === value);
  return (
    <section className="card">
      <h2>Marime nod dupa</h2>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {definitions.map((d) => (
          <option key={d.key} value={d.key}>
            {d.label}
          </option>
        ))}
      </select>
      {current && (
        <small className="hint block">
          {current.description}
          {!current.higher_is_more_influential && ' Nodurile mari au constrangere mica.'}
        </small>
      )}
    </section>
  );
}
