export function fmt(value, digits = 3) {
  if (value === null || value === undefined) return '-';
  if (typeof value !== 'number') return String(value);
  if (Number.isInteger(value)) return value.toLocaleString('ro-RO');
  return value.toFixed(digits);
}
