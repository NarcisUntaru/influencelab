// Paleta categoriala din Tema A, extinsa pentru retele cu multe comunitati.
export const COMMUNITY_COLORS = [
  '#257de0',
  '#f47230',
  '#00b894',
  '#f2a600',
  '#ee7fac',
  '#008a17',
  '#6a4ce2',
  '#ec4647',
  '#0aa5b8',
  '#9c6b3e',
  '#7f8c1f',
  '#b04fb7',
];
export const NEUTRAL = '#9aa4b2';

export function communityColor(index) {
  if (index === undefined || index === null) return NEUTRAL;
  return index < COMMUNITY_COLORS.length ? COMMUNITY_COLORS[index] : NEUTRAL;
}
