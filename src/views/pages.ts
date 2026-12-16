import { SECTIONS, type Album, type Env, type Photo, type SectionDef } from '../types';
import { esc, fmtDate } from '../lib/util';
import { icons, starburst } from './icons';
import { boomerang, jsonData, layout } from './layout';

export const mediaUrl = (key: string) => `/media/${key.split('/').map(encodeURIComponent).join('/')}`;

const orbit = `<div class="orbit" aria-hidden="true"><svg viewBox="0 0 400 400">
  <g class="spin">
    <ellipse class="ring" cx="200" cy="200" rx="180" ry="66"/>
    <ellipse class="ring" cx="200" cy="200" rx="180" ry="66" transform="rotate(60 200 200)"/>
    <ellipse class="ring" cx="200" cy="200" rx="180" ry="66" transform="rotate(-60 200 200)"/>
    <circle cx="380" cy="200" r="9" fill="#D9BE9C"/><circle cx="110" cy="122" r="7" fill="#796D63"/><circle cx="110" cy="278" r="6" fill="#EDE4D8"/>
  </g>
  <circle cx="200" cy="200" r="62" fill="#302C28"/><circle cx="200" cy="200" r="62" fill="none" stroke="#796D63" stroke-width="2"/>
  <g transform="translate(160 160) scale(2)">${starburst().replace('class="burst"', 'class="burst" width="40" height="40"')}</g>
</svg></div>`;

export function homePage(env: Env, s: Record<string, string>, latest: Photo[]) {
  const tiles = SECTIONS.filter((x) => x.slug !== 'home').map((x) =>
    `<a class="tile" href="${x.path}">${icons[x.icon]}${x.built ? '' : '<em class="soon">Pronto</em>'}<b>${esc(x.title)}</b><span>${esc(x.blurb)}</span></a>`).join('');
  const strip = latest.length ? `<section class="band tight"><div class="wrap">
    <div class="sec-head"><h2>Últimas fotografías</h2><a href="/fotografia">Ver todas →</a></div>
    <div class="strip">${latest.map((p) => `<a href="/fotografia#foto-${p.id}" aria-label="${esc(p.title || 'Fotografía')}"><img src="${mediaUrl(p.thumb_key)}" alt="${esc(p.title)}" loading="lazy" width="300" height="300"></a>`).join('')}</div>
  </div></section>` : '';
  const body = `<section class="hero"><div class="wrap">
    <div><h1>${esc(s.home_title || 'Hola, soy Dino.')}</h1>${boomerang}<p>${esc(s.home_text || '')}</p>
      <div class="actions"><a class="btn" href="/fotografia">${icons.fotografia} Ver fotografías</a><a class="btn ghost" href="/about">Sobre mí</a></div></div>
    ${orbit}
  </div></section>
  <section class="band"><div class="wrap"><h2>Explora</h2><div class="tiles">${tiles}</div></div></section>
  ${strip}`;
  return layout(env, { title: '', current: 'home', body, path: '/' });
}

export function constructionPage(env: Env, sec: SectionDef | null, path: string) {
  const title = sec ? sec.title : 'Página';
  const body = `<section class="construct"><div class="wrap"><div class="sign">${starburst()}
    <div class="stripes"></div>${icons.wrench}
    <h1>${esc(title)} está en construcción</h1>
    <p>Estoy preparando esta sección con cariño. Vuelve pronto, mientras tanto puedes ver mis fotografías.</p>
    <a class="btn" href="/fotografia">${icons.fotografia} Ir a Fotografía</a>
  </div></div></section>`;
  return layout(env, { title: `${title} (en construcción)`, current: sec?.slug, body, path });
}

export function notFoundPage(env: Env, path: string) {
  const body = `<section class="construct"><div class="wrap"><div class="sign">${starburst()}
    <h1>Esta página no existe</h1><p>Puede que el enlace esté mal escrito o que la página se haya movido.</p>
    <a class="btn" href="/">Volver al inicio</a></div></div></section>`;
  return layout(env, { title: 'Página no encontrada', body, path });
}

export function messagePage(env: Env, title: string, text: string) {
  const body = `<section class="construct"><div class="wrap"><div class="sign">${starburst()}
    <h1>${esc(title)}</h1><p>${esc(text)}</p><a class="btn" href="/">Volver al inicio</a></div></div></section>`;
  return layout(env, { title, body, path: '/' });
}

export interface PublicPhoto { id: number; a: number | null; t: string; d: string; df: string; l: string; x: string; p: string; th: string; w: number; h: number; n: number }

export const toPublic = (p: Photo): PublicPhoto => ({
  id: p.id, a: p.album_id, t: p.title, d: p.taken_at, df: fmtDate(p.taken_at), l: p.location, x: p.description,
  p: mediaUrl(p.preview_key), th: mediaUrl(p.thumb_key), w: p.width, h: p.height, n: p.downloads,
});

export function photoTile(p: PublicPhoto, many: number) {
  const ratio = p.w && p.h ? ` width="${p.w}" height="${p.h}"` : '';
  const meta = [p.l, p.df].filter(Boolean).map(esc).join(' · ');
  return `<figure class="art" id="foto-${p.id}">
    <a class="frame" href="#foto-${p.id}" data-id="${p.id}" aria-label="Ver ${esc(p.t || 'fotografía')} en grande">
      <img src="${esc(p.p)}" alt="${esc(p.t)}" loading="lazy" decoding="async"${ratio}>
      ${p.n > many ? '<span class="hot">Esta imagen tiene muchas descargas</span>' : ''}
    </a>
    <figcaption class="placard"><b>${esc(p.t || 'Sin título')}</b>${meta ? `<span>${meta}</span>` : ''}</figcaption>
  </figure>`;
}

export function photoPage(env: Env, o: { albums: Album[]; photos: PublicPhoto[]; current: Album | null; many: number; turnstile: string }) {
  const shown = o.current ? o.photos.filter((p) => p.a === o.current!.id) : o.photos;
  const albumsWithPhotos = o.albums.filter((a) => o.photos.some((p) => p.a === a.id));
  const chips = [`<a class="chip" href="/fotografia" data-album=""${o.current ? '' : ' aria-current="page"'}>Todas</a>`]
    .concat(albumsWithPhotos.map((a) => `<a class="chip" href="/fotografia/album/${esc(a.slug)}" data-album="${a.id}"${o.current?.id === a.id ? ' aria-current="page"' : ''}>${esc(a.name)}</a>`)).join('');
  const info = o.current ? `<div class="album-info" id="album-info"><h2>${esc(o.current.name)}</h2>${o.current.description ? `<p>${esc(o.current.description)}</p>` : ''}</div>` : '<div class="album-info" id="album-info" hidden></div>';
  const grid = shown.length ? shown.map((p) => photoTile(p, o.many)).join('') : '';
  const body = `<div class="hall"><section class="wrap page-head gallery-head"><h1>Fotografía</h1>${boomerang}
    <p>Recorre la sala completa o entra a un álbum. Haz clic en cualquier obra para verla de cerca y llevártela en su calidad máxima.</p></section>
  <section class="wrap hall-wall">
    ${albumsWithPhotos.length ? `<nav class="albums" aria-label="Álbumes">${chips}</nav>` : ''}
    ${info}
    <div class="gallery" id="gallery">${grid}</div>
    <p class="empty" id="empty"${shown.length ? ' hidden' : ''}>La sala todavía está vacía. Pronto colgaré las primeras fotografías.</p>
  </section></div>
  <div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Visor de fotografías">
    <div class="lb-stage">
      <div class="lb-img"><img id="lb-img" alt=""></div>
      <button class="lb-nav lb-prev" id="lb-prev" type="button" aria-label="Foto anterior">${icons.prev}</button>
      <button class="lb-nav lb-next" id="lb-next" type="button" aria-label="Foto siguiente">${icons.next}</button>
      <div class="lb-thumbs" id="lb-thumbs" aria-label="Otras fotografías"></div>
    </div>
    <aside class="lb-side">
      <button class="lb-close" id="lb-close" type="button" aria-label="Cerrar visor">${icons.close}</button>
      <div class="lb-count">${icons.download}<span><b id="lb-n">0</b> <span id="lb-nw">descargas</span></span></div>
      <h2 id="lb-title"></h2>
      <div class="lb-meta" id="lb-date">${icons.calendar}<span></span></div>
      <div class="lb-meta" id="lb-loc">${icons.pin}<span></span></div>
      <p class="lb-text" id="lb-text"></p>
      <p class="lb-pos" id="lb-pos"></p>
      <button class="btn" id="lb-dl" type="button">${icons.download} Descargar foto</button>
    </aside>
  </div>
  <div class="modal" id="dl" role="dialog" aria-modal="true" aria-labelledby="dl-title">
    <form class="modal-box" id="dl-form" novalidate>
      <h2 id="dl-title">Recibe la foto por correo</h2>
      <p>Te enviaré un archivo comprimido con dos versiones de <b id="dl-photo"></b>: la original en calidad máxima y otra en formato 9:16 para fondo de pantalla.</p>
      <label for="dl-email">Tu correo electrónico</label>
      <input type="email" id="dl-email" name="email" autocomplete="email" inputmode="email" required maxlength="254" placeholder="tu@correo.com">
      <div class="hp" aria-hidden="true"><label for="dl-web">No llenar</label><input type="text" id="dl-web" name="website" tabindex="-1" autocomplete="off"></div>
      <label class="check"><input type="checkbox" id="dl-sub" name="subscribe"> Quiero recibir un aviso cuando publique algo nuevo en el blog, fotografía, videos y demás secciones.</label>
      <p class="notice" id="dl-notice">No haré spam. Tu correo solo se usa para enviarte este archivo.</p>
      ${o.turnstile ? `<div class="cf-turnstile" data-sitekey="${esc(o.turnstile)}" data-theme="dark" data-language="es"></div>` : ''}
      <div class="modal-actions"><button class="btn" type="submit" id="dl-send">Enviarme la foto</button><button class="btn ghost" type="button" id="dl-cancel">Cancelar</button></div>
      <p class="msg" id="dl-msg" role="status" aria-live="polite"></p>
    </form>
  </div>
  ${jsonData('photo-data', { photos: o.photos, albums: albumsWithPhotos.map((a) => ({ id: a.id, slug: a.slug, name: a.name, description: a.description })), many: o.many, current: o.current?.id ?? null })}`;
  const scripts = ['/static/js/gallery.js?v=1'];
  if (o.turnstile) scripts.push('https://challenges.cloudflare.com/turnstile/v0/api.js');
  const path = o.current ? `/fotografia/album/${o.current.slug}` : '/fotografia';
  return layout(env, {
    title: o.current ? `${o.current.name} · Fotografía` : 'Fotografía', current: 'fotografia', body, scripts, path,
    desc: o.current?.description?.slice(0, 160) || 'Álbum de fotografías de Dino Dichiara. Descarga las imágenes en calidad máxima.',
  });
}
