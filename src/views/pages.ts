import { VISIBLE_SECTIONS, type Album, type Env, type Photo, type SectionDef } from '../types';
import { esc } from '../lib/util';
import { fill, fmtDateL, pick, SECTION_TEXT, t, type Lang } from '../i18n';
import { icons } from './icons';
import { brandBadge, brandWings } from './brand';
import { boomerang, jsonData, layout, sectionTitle } from './layout';

export const mediaUrl = (key: string) => `/media/${key.split('/').map(encodeURIComponent).join('/')}`;

export function homePage(env: Env, lang: Lang, s: Record<string, string>, latest: Photo[]) {
  const L = t(lang);
  const tiles = VISIBLE_SECTIONS.filter((x) => x.slug !== 'home').map((x) =>
    `<a class="tile" href="${x.path}">${icons[x.icon]}${x.built ? '' : `<em class="soon">${esc(L.soon)}</em>`}<b>${esc(sectionTitle(x.slug, lang))}</b><span>${esc(SECTION_TEXT[x.slug]?.[lang].blurb ?? '')}</span>${brandBadge('tile-badge')}</a>`).join('');
  const strip = latest.length ? `<section class="band tight"><div class="wrap">
    <div class="sec-head"><h2>${esc(L.latestPhotos)}</h2><a href="/fotografia">${esc(L.seeAll)}</a></div>
    <div class="strip">${latest.map((p) => { const ti = pick(lang, p.title, p.title_en); return `<a href="/fotografia#foto-${p.id}" aria-label="${esc(ti || L.photo)}"><img src="${mediaUrl(p.thumb_key)}" alt="${esc(ti)}" loading="lazy" width="300" height="300"></a>`; }).join('')}</div>
  </div></section>` : '';
  const title = lang === 'en' ? (s.home_title_en || L.homeTitle) : (s.home_title || L.homeTitle);
  const text = lang === 'en' ? (s.home_text_en || L.homeText) : (s.home_text || '');
  const body = `<section class="hero"><div class="wrap">
    ${brandWings('hero-brand', esc(env.SITE_NAME))}
    <div><h1>${esc(title)}</h1>${boomerang}<p>${esc(text)}</p>
      <div class="actions"><a class="btn" href="/fotografia">${icons.fotografia} ${esc(L.seePhotos)}</a><a class="btn ghost" href="/about">${esc(L.aboutMe)}</a></div></div>
  </div></section>
  <section class="band"><div class="wrap"><h2>${esc(L.explore)}</h2><div class="tiles">${tiles}</div></div></section>
  ${strip}`;
  return layout(env, lang, { title: '', current: 'home', body, path: '/' });
}

// Texto de Dino, tal cual (igual en español e inglés, no se traduce)
export const ABOUT_SUBTITLE = 'Fiummmba, samba barmaba, suculini, Sergio Rodriguez, Fuimmba. GERMAN GARMENDIA… Bueno che… Basta!';

export function aboutPage(env: Env, lang: Lang) {
  const title = sectionTitle('about', lang);
  const body = `<section class="wrap page-head about-head"><h1>${esc(title)}</h1>${boomerang}
    <h2 class="subtitle">${esc(ABOUT_SUBTITLE)}</h2></section>`;
  return layout(env, lang, { title, current: 'about', body, path: '/about' });
}

export function constructionPage(env: Env, lang: Lang, sec: SectionDef | null, path: string) {
  const L = t(lang);
  const title = sec ? sectionTitle(sec.slug, lang) : L.page;
  const body = `<section class="construct"><div class="wrap"><div class="sign">${brandBadge('burst')}
    <div class="stripes"></div>${icons.wrench}
    <h1>${esc(title)} ${esc(L.underConstruction)}</h1>
    <p>${esc(L.constructionText)}</p>
    <a class="btn" href="/fotografia">${icons.fotografia} ${esc(L.goPhotos)}</a>
  </div></div></section>`;
  return layout(env, lang, { title: `${title} ${L.constructionTitle}`, current: sec?.slug, body, path });
}

export function notFoundPage(env: Env, lang: Lang, path: string) {
  const L = t(lang);
  const body = `<section class="construct"><div class="wrap"><div class="sign">${brandBadge('burst')}
    <h1>${esc(L.notFoundTitle)}</h1><p>${esc(L.notFoundText)}</p>
    <a class="btn" href="/">${esc(L.backHome)}</a></div></div></section>`;
  return layout(env, lang, { title: L.notFoundShort, body, path });
}

export function messagePage(env: Env, lang: Lang, title: string, text: string) {
  const body = `<section class="construct"><div class="wrap"><div class="sign">${brandBadge('burst')}
    <h1>${esc(title)}</h1><p>${esc(text)}</p><a class="btn" href="/">${esc(t(lang).backHome)}</a></div></div></section>`;
  return layout(env, lang, { title, body, path: '/' });
}

export interface PublicPhoto { id: number; a: number | null; t: string; d: string; df: string; l: string; x: string; p: string; th: string; w: number; h: number; n: number }

export const toPublic = (p: Photo, lang: Lang): PublicPhoto => ({
  id: p.id, a: p.album_id, t: pick(lang, p.title, p.title_en), d: p.taken_at, df: fmtDateL(p.taken_at, lang), l: p.location, x: pick(lang, p.description, p.description_en),
  p: mediaUrl(p.preview_key), th: mediaUrl(p.thumb_key), w: p.width, h: p.height, n: p.downloads,
});

export function photoTile(p: PublicPhoto, many: number, lang: Lang) {
  const L = t(lang);
  const ratio = p.w && p.h ? ` width="${p.w}" height="${p.h}"` : '';
  const meta = [p.l, p.df].filter(Boolean).map(esc).join(' · ');
  return `<figure class="art" id="foto-${p.id}">
    <a class="frame" href="#foto-${p.id}" data-id="${p.id}" aria-label="${esc(fill(L.viewLarge, p.t || L.thisPhoto))}">
      <img src="${esc(p.p)}" alt="${esc(p.t)}" loading="lazy" decoding="async"${ratio}>
      ${p.n > many ? `<span class="hot">${esc(L.manyDownloads)}</span>` : ''}
    </a>
    <figcaption class="placard"><b>${esc(p.t || L.untitled)}</b>${meta ? `<span>${meta}</span>` : ''}</figcaption>
  </figure>`;
}

export function photoPage(env: Env, lang: Lang, o: { albums: Album[]; photos: PublicPhoto[]; current: Album | null; many: number; turnstile: string }) {
  const L = t(lang);
  const aName = (a: Album) => pick(lang, a.name, a.name_en);
  const aDesc = (a: Album) => pick(lang, a.description, a.description_en);
  const shown = o.current ? o.photos.filter((p) => p.a === o.current!.id) : o.photos;
  const albumsWithPhotos = o.albums.filter((a) => o.photos.some((p) => p.a === a.id));
  const chips = [`<a class="chip" href="/fotografia" data-album=""${o.current ? '' : ' aria-current="page"'}>${esc(L.all)}</a>`]
    .concat(albumsWithPhotos.map((a) => `<a class="chip" href="/fotografia/album/${esc(a.slug)}" data-album="${a.id}"${o.current?.id === a.id ? ' aria-current="page"' : ''}>${esc(aName(a))}</a>`)).join('');
  const info = o.current ? `<div class="album-info" id="album-info"><h2>${esc(aName(o.current))}</h2>${aDesc(o.current) ? `<p>${esc(aDesc(o.current))}</p>` : ''}</div>` : '<div class="album-info" id="album-info" hidden></div>';
  const grid = shown.length ? shown.map((p) => photoTile(p, o.many, lang)).join('') : '';
  const photoWord = sectionTitle('fotografia', lang);
  const body = `<div class="hall"><section class="wrap page-head gallery-head"><h1>${esc(photoWord)}</h1>${boomerang}
    <p>${esc(L.galleryIntro)}</p></section>
  <section class="wrap hall-wall">
    ${albumsWithPhotos.length ? `<nav class="albums" aria-label="${esc(L.albums)}">${chips}</nav>` : ''}
    ${info}
    <div class="gallery" id="gallery">${grid}</div>
    <p class="empty" id="empty"${shown.length ? ' hidden' : ''}>${esc(L.emptyHall)}</p>
  </section></div>
  <div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="${esc(L.viewer)}">
    <div class="lb-stage">
      <div class="lb-img"><img id="lb-img" alt=""></div>
      <button class="lb-nav lb-prev" id="lb-prev" type="button" aria-label="${esc(L.prev)}">${icons.prev}</button>
      <button class="lb-nav lb-next" id="lb-next" type="button" aria-label="${esc(L.next)}">${icons.next}</button>
      <div class="lb-thumbs" id="lb-thumbs" aria-label="${esc(L.others)}"></div>
    </div>
    <aside class="lb-side">
      <button class="lb-close" id="lb-close" type="button" aria-label="${esc(L.closeViewer)}">${icons.close}</button>
      <div class="lb-count">${icons.download}<span><b id="lb-n">0</b> <span id="lb-nw">${esc(L.downloadN)}</span></span></div>
      <h2 id="lb-title"></h2>
      <div class="lb-meta" id="lb-date">${icons.calendar}<span></span></div>
      <div class="lb-meta" id="lb-loc">${icons.pin}<span></span></div>
      <p class="lb-text" id="lb-text"></p>
      <p class="lb-pos" id="lb-pos"></p>
      <button class="btn" id="lb-dl" type="button">${icons.download} ${esc(L.downloadBtn)}</button>
    </aside>
  </div>
  <div class="modal" id="dl" role="dialog" aria-modal="true" aria-labelledby="dl-title">
    <form class="modal-box" id="dl-form" novalidate>
      <h2 id="dl-title">${esc(L.dlTitle)}</h2>
      <p>${fill(esc(L.dlIntro), '<b id="dl-photo"></b>')}</p>
      <label for="dl-email">${esc(L.yourEmail)}</label>
      <input type="email" id="dl-email" name="email" autocomplete="email" inputmode="email" required maxlength="254" placeholder="${esc(L.emailPh)}">
      <div class="hp" aria-hidden="true"><label for="dl-web">${esc(L.dontFill)}</label><input type="text" id="dl-web" name="website" tabindex="-1" autocomplete="off"></div>
      <label class="check"><input type="checkbox" id="dl-sub" name="subscribe"> ${esc(L.subscribe)}</label>
      <p class="notice" id="dl-notice">${esc(L.noSpam)}</p>
      ${o.turnstile ? `<div class="cf-turnstile" data-sitekey="${esc(o.turnstile)}" data-theme="dark" data-language="${lang}"></div>` : ''}
      <div class="modal-actions"><button class="btn" type="submit" id="dl-send">${esc(L.send)}</button><button class="btn ghost" type="button" id="dl-cancel">${esc(L.cancel)}</button></div>
      <p class="msg" id="dl-msg" role="status" aria-live="polite"></p>
    </form>
  </div>
  ${jsonData('photo-data', {
    photos: o.photos, many: o.many, current: o.current?.id ?? null, lang,
    albums: albumsWithPhotos.map((a) => ({ id: a.id, slug: a.slug, name: aName(a), description: aDesc(a) })),
    t: {
      photo: photoWord, untitled: L.untitled, viewLarge: L.viewLarge, thisPhoto: L.thisPhoto, many: L.manyDownloads,
      d1: L.download1, dn: L.downloadN, of: L.of, noSpam: L.noSpam, subNotice: L.subNotice, send: L.send, sent: L.sent,
      sending: L.sending, badEmail: L.badEmail, error: L.genericError, offline: L.offline, photoN: L.photo,
    },
  })}`;
  const scripts = ['/static/js/gallery.js?v=2'];
  if (o.turnstile) scripts.push('https://challenges.cloudflare.com/turnstile/v0/api.js');
  const path = o.current ? `/fotografia/album/${o.current.slug}` : '/fotografia';
  return layout(env, lang, {
    title: o.current ? `${aName(o.current)} · ${photoWord}` : photoWord, current: 'fotografia', body, scripts, path,
    desc: (o.current && aDesc(o.current).slice(0, 160)) || L.galleryDesc,
  });
}
