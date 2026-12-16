// Iconos propios con estilo mid-century (era atómica): trazos redondeados, estrellas y búmeran.
const svg = (body: string, cls = 'ico') =>
  `<svg class="${cls}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const spark = (x: number, y: number, r = 3) =>
  `<path d="M${x} ${y - r}v${2 * r}M${x - r} ${y}h${2 * r}M${x - r * 0.6} ${y - r * 0.6}l${r * 1.2} ${r * 1.2}M${x + r * 0.6} ${y - r * 0.6}l${-r * 1.2} ${r * 1.2}" stroke-width="1.4"/>`;

export const icons: Record<string, string> = {
  home: svg(`<path d="M5 15 16 6l11 9"/><path d="M8 13v13h16V13"/><path d="M14 26v-7h4v7"/>${spark(25, 5)}`),
  fotografia: svg(`<rect x="4" y="10" width="24" height="16" rx="5"/><path d="M11 10l2-4h6l2 4"/><circle cx="16" cy="18" r="5"/><circle cx="16" cy="18" r="1.6" fill="currentColor"/>${spark(25, 5, 2.6)}`),
  videos: svg(`<rect x="3" y="9" width="19" height="15" rx="5"/><path d="M22 14l7-4v13l-7-4"/><path d="M10 13.5v6l5-3z" fill="currentColor"/>${spark(26, 4, 2.4)}`),
  educacion: svg(`<circle cx="16" cy="16" r="2.4" fill="currentColor"/><ellipse cx="16" cy="16" rx="12" ry="4.6"/><ellipse cx="16" cy="16" rx="12" ry="4.6" transform="rotate(60 16 16)"/><ellipse cx="16" cy="16" rx="12" ry="4.6" transform="rotate(-60 16 16)"/>`),
  blog: svg(`<path d="M8 25c1-6 3-11 9-17l7 7c-6 6-11 8-17 9z"/><path d="M8 25l6-6"/><circle cx="15.5" cy="17.5" r="1.6"/><path d="M5 28h12"/>${spark(26, 6, 2.6)}`),
  proyectos: svg(`<path d="M16 3c5 4 7 9 6 16h-12c-1-7 1-12 6-16z"/><circle cx="16" cy="12" r="2.4"/><path d="M10 19l-4 5 5-1M22 19l4 5-5-1"/><path d="M14 23l2 5 2-5"/>`),
  cars: svg(`<path d="M3 20c0-3 2-4 5-4l4-5c1-1 2-1.5 4-1.5h4c2 0 3 .7 4 2l3 4.5c2 .3 3 1.6 3 4v2H3z"/><circle cx="9" cy="22" r="3"/><circle cx="23" cy="22" r="3"/><path d="M13 15.5h11"/><path d="M27 15l2-4" stroke-width="1.6"/>`),
  about: svg(`<circle cx="16" cy="11" r="5"/><path d="M6 27c1-6 5-9 10-9s9 3 10 9"/><path d="M3 7c3-3 6-3 8-1" stroke-width="1.6"/>${spark(27, 6, 2.4)}`),
  download: svg(`<path d="M16 5v15"/><path d="M10 14l6 6 6-6"/><path d="M6 25h20"/>`),
  close: svg(`<path d="M8 8l16 16M24 8 8 24"/>`),
  prev: svg(`<path d="M20 6 10 16l10 10"/>`),
  next: svg(`<path d="M12 6l10 10-10 10"/>`),
  pin: svg(`<path d="M16 28s-8-8-8-14a8 8 0 0 1 16 0c0 6-8 14-8 14z"/><circle cx="16" cy="14" r="3"/>`),
  calendar: svg(`<rect x="5" y="7" width="22" height="20" rx="4"/><path d="M5 13h22M11 4v6M21 4v6"/>`),
  menu: svg(`<path d="M5 9h22M5 16h22M5 23h22"/>`),
  wrench: svg(`<path d="M20 4a6 6 0 0 0-5.7 7.9L5 21.2 10.8 27l9.3-9.3A6 6 0 0 0 28 12l-4 4-4-1-1-4 4-4a6 6 0 0 0-3-3z"/>`),
};

// Estrella atómica para el logotipo y decoraciones
export const starburst = (cls = 'burst') =>
  `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true"><g stroke="currentColor" stroke-width="2.2" stroke-linecap="round">${Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4, r1 = 5, r2 = i % 2 ? 13 : 19;
    return `<line x1="${(20 + r1 * Math.cos(a)).toFixed(1)}" y1="${(20 + r1 * Math.sin(a)).toFixed(1)}" x2="${(20 + r2 * Math.cos(a)).toFixed(1)}" y2="${(20 + r2 * Math.sin(a)).toFixed(1)}"/>`;
  }).join('')}</g><circle cx="20" cy="20" r="3.2" fill="currentColor"/></svg>`;
