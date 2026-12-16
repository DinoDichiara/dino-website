import { SECTIONS, type Env } from '../types';
import { esc } from '../lib/util';
import { icons, starburst } from './icons';

export const boomerang = `<svg class="boomerang" viewBox="0 0 120 18" aria-hidden="true"><path d="M2 14C30 2 50 2 60 9s30 7 58-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;

export function layout(env: Env, o: { title: string; current?: string; body: string; desc?: string; scripts?: string[]; path?: string }) {
  const nav = SECTIONS.map((s) =>
    `<a href="${s.path}"${o.current === s.slug ? ' aria-current="page"' : ''}>${icons[s.icon]}<span>${esc(s.title)}</span></a>`).join('');
  const fullTitle = o.title ? `${o.title} · ${env.SITE_NAME}` : env.SITE_NAME;
  const desc = o.desc || 'Sitio personal de Dino Dichiara: fotografía, videos, educación, blog, proyectos tech y autos.';
  const canonical = env.SITE_URL + (o.path ?? '/');
  return `<!doctype html>
<html lang="es" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(canonical)}">
<meta name="theme-color" content="#190F06">
<link rel="icon" href="/static/icons/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/static/fonts/josefin-sans-latin-300-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/static/fonts/jost-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/static/css/site.css?v=1">
</head>
<body>
<a class="skip" href="#contenido">Saltar al contenido</a>
<header class="top">
  <div class="wrap">
    <a class="logo" href="/" aria-label="Dino Dichiara, ir al inicio">${starburst()}<span>Dino Dichiara</span></a>
    <button class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="nav">${icons.menu}<span>Menú</span></button>
    <nav class="nav" id="nav" aria-label="Secciones">${nav}</nav>
  </div>
</header>
<main id="contenido">${o.body}</main>
<footer>
  <div class="wrap">
    <a class="logo" href="/">${starburst()}<span>Dino Dichiara</span></a>
    <nav aria-label="Pie de página">${SECTIONS.map((s) => `<a href="${s.path}">${esc(s.title)}</a>`).join('')}</nav>
    <small>© ${new Date().getUTCFullYear()} Dino Dichiara</small>
  </div>
</footer>
<script src="/static/js/site.js?v=1" defer></script>
${(o.scripts || []).map((s) => `<script src="${esc(s)}" defer></script>`).join('\n')}
</body>
</html>`;
}

// Inserta datos JSON en la página de forma segura (sin poder cerrar la etiqueta <script>)
export const jsonData = (id: string, data: unknown) =>
  `<script type="application/json" id="${id}">${JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')}</script>`;
