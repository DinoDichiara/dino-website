// Logo de marca "Alas de cumbre": alas curvas + anillo con dos picos de montaña.
// Sin <mask> ni <clipPath> (no usan ids), así se puede repetir varias veces en la misma página.
// Color: currentColor, para que cada uso decida el tono desde CSS.

// Picos dentro del anillo (coordenadas originales; el anillo está centrado en 120,60 con r=26)
const PEAKS =
  '<path d="M113 45L131 72H105.27A19 19 0 0 1 101.19 62.71Z"/>' +
  '<path d="M124.27 56.5L129 50L138.7 63.34A19 19 0 0 1 134.73 72H134.6Z"/>';
const RING = '<circle cx="120" cy="60" r="26" fill="none" stroke="currentColor" stroke-width="5.5"/>';

const WINGS = [[50, 76, 14], [61, 64, 10], [72, 52, 6]].map(([y, L, rise]) => {
  const x1 = 88 - L;
  const d = `M88 ${y - 3.5}Q${+(88 - L * 0.55).toFixed(2)} ${y - 3.5} ${x1} ${y - 3.5 - rise}L${x1 + 9} ${y + 3.5 - rise}Q${88 - L * 0.5} ${y + 3.5} 88 ${y + 3.5}Z`;
  return `<path d="${d}"/><path d="${d}" transform="matrix(-1 0 0 1 240 0)"/>`;
}).join('');

/** Logo completo con alas (proporción 224×72). */
export const brandWings = (cls = 'brand', label = '') =>
  `<svg class="${cls}" viewBox="8 24 224 72" fill="currentColor"${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}>${WINGS}${RING}${PEAKS}</svg>`;

/** Versión circular, sin alas (cuadrada). */
export const brandBadge = (cls = 'badge') =>
  `<svg class="${cls}" viewBox="91 31 58 58" fill="currentColor" aria-hidden="true">${RING}${PEAKS}</svg>`;
