import { VISIBLE_SECTIONS, type Env } from '../types';
import { esc } from '../lib/util';
import { LANGS, SECTION_TEXT, t, type Lang } from '../i18n';
import { icons } from './icons';
import { brandBadge } from './brand';

export const boomerang = `<svg class="boomerang" viewBox="0 0 120 18" aria-hidden="true"><path d="M2 14C30 2 50 2 60 9s30 7 58-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;

export const sectionTitle = (slug: string, lang: Lang) => SECTION_TEXT[slug]?.[lang].title ?? slug;

export function layout(env: Env, lang: Lang, o: { title: string; current?: string; body: string; desc?: string; scripts?: string[]; path?: string }) {
  const L = t(lang);
  const nav = VISIBLE_SECTIONS.map((s) =>
    `<a href="${s.path}"${o.current === s.slug ? ' aria-current="page"' : ''}>${icons[s.icon]}<span>${esc(sectionTitle(s.slug, lang))}</span></a>`).join('');
  const fullTitle = o.title ? `${o.title} · ${env.SITE_NAME}` : env.SITE_NAME;
  const desc = o.desc || L.siteDesc;
  const path = o.path ?? '/';
  const canonical = `${env.SITE_URL}${path}?lang=${lang}`;
  const alternates = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${esc(`${env.SITE_URL}${path}?lang=${l}`)}">`).join('\n')
    + `\n<link rel="alternate" hreflang="x-default" href="${esc(env.SITE_URL + path)}">`;
  // Selector de idioma: enlaces normales (funcionan sin JavaScript); el servidor guarda la elección en una cookie
  const switcher = `<div class="lang" role="group" aria-label="${esc(L.langLabel)}">${LANGS.map((l) =>
    `<a href="${esc(path)}?lang=${l}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ` title="${esc(L.langSwitch)}" aria-label="${esc(L.langSwitch)}"`}>${l.toUpperCase()}</a>`).join('')}</div>`;
  return `<!doctype html>
<html lang="${lang}" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
${alternates}
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${lang === 'es' ? 'es_ES' : 'en_US'}">
<meta property="og:url" content="${esc(canonical)}">
<meta name="theme-color" content="#190F06">
<link rel="icon" href="/static/icons/favicon.svg?v=2" type="image/svg+xml">
<link rel="icon" href="/static/icons/favicon-32.png?v=2" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/static/icons/apple-touch-icon.png?v=2">
<link rel="preload" href="/static/fonts/josefin-sans-latin-300-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/static/fonts/jost-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/static/css/site.css?v=5">
</head>
<body>
<a class="skip" href="#contenido">${esc(L.skip)}</a>
<header class="top">
  <div class="wrap">
    <a class="logo" href="/" aria-label="${esc(L.homeLabel)}">${brandBadge('mark')}<span>Dino Dichiara</span></a>
    <nav class="nav" id="nav" aria-label="${esc(L.sections)}">${nav}</nav>
    ${switcher}
    <button class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="nav">${icons.menu}<span>${esc(L.menu)}</span></button>
  </div>
</header>
<main id="contenido">${o.body}</main>
<footer>
  <div class="wrap">
    <a class="logo" href="/">${brandBadge('mark')}<span>Dino Dichiara</span></a>
    <nav aria-label="${esc(L.footerNav)}">${VISIBLE_SECTIONS.map((s) => `<a href="${s.path}">${esc(sectionTitle(s.slug, lang))}</a>`).join('')}</nav>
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
