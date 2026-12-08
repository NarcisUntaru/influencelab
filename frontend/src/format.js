export function fmt(value, digits = 3) {
  if (value === null || value === undefined) return '-';
  if (typeof value !== 'number') return String(value);
  if (Number.isInteger(value)) return value.toLocaleString('ro-RO');
  return value.toFixed(digits);
}

// Pentru indicatori: intregii raman intregi, restul cu 4 cifre semnificative.
export function fmtMetric(value) {
  if (value === null || value === undefined) return '-';
  if (Number.isInteger(value)) return String(value);
  if (value !== 0 && Math.abs(value) < 1e-3) return value.toExponential(2);
  return String(Number(value.toPrecision(4)));
}
