import { Hono } from 'hono';
import type { AppEnv, Photo } from '../types';
import { clampStr, getSettings, normalizeEmail, randomToken, slugify, toInt } from '../lib/util';
import { sendNotice } from '../lib/mail';
import { mediaUrl } from '../views/pages';
import { isLang, SECTION_TEXT } from '../i18n';

export const admin = new Hono<AppEnv>();

// Límites de subida por archivo (Workers acepta hasta 100 MB por petición)
const LIMITS: Record<string, { max: number; types: RegExp }> = {
  original: { max: 45 * 1024 * 1024, types: /^image\/(jpeg|png|webp|tiff|heic|heif|avif)$/ },
  wallpaper: { max: 25 * 1024 * 1024, types: /^image\/jpeg$/ },
  preview: { max: 4 * 1024 * 1024, types: /^image\/(webp|jpeg)$/ },
  thumb: { max: 1024 * 1024, types: /^image\/(webp|jpeg)$/ },
  zip: { max: 70 * 1024 * 1024, types: /^application\/(zip|x-zip-compressed|octet-stream)$/ },
};
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/tiff': 'tif', 'image/heic': 'heic', 'image/heif': 'heif', 'image/avif': 'avif' };

const bad = (c: any, error: string, status = 400) => c.json({ ok: false, error }, status);
const dateOk = (d: string) => d === '' || /^\d{4}-\d{2}-\d{2}$/.test(d);

admin.get('/state', async (c) => {
  const env = c.env;
  const [albums, photos, subs, settings, today] = await Promise.all([
    env.DB.prepare('SELECT a.*, (SELECT COUNT(*) FROM photos p WHERE p.album_id = a.id) AS count FROM albums a ORDER BY sort, name').all(),
    env.DB.prepare('SELECT * FROM photos ORDER BY sort, taken_at DESC, id DESC').all<Photo>(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM subscribers').first<{ n: number }>(),
    getSettings(env),
    env.DB.prepare("SELECT status, COUNT(*) AS n FROM download_requests WHERE created_at > datetime('now','-1 day') GROUP BY status").all(),
  ]);
  return c.json({
    ok: true, admin: c.get('adminEmail'), settings, albums: albums.results,
    photos: photos.results.map((p) => ({ ...p, preview_url: mediaUrl(p.preview_key), thumb_url: mediaUrl(p.thumb_key) })),
    subscribers: subs?.n ?? 0, last24h: today.results,
  });
});

admin.put('/settings', async (c) => {
  const b = (await c.req.json().catch(() => null)) as any;
  if (!b) return bad(c, 'Datos no válidos.');
  const vals: [string, string][] = [
    ['home_title', clampStr(b.home_title, 120)], ['home_text', clampStr(b.home_text, 600)],
    ['home_title_en', clampStr(b.home_title_en, 120)], ['home_text_en', clampStr(b.home_text_en, 600)],
    ['limit_ip_hour', String(toInt(b.limit_ip_hour, 5, 1, 100))], ['limit_email_day', String(toInt(b.limit_email_day, 10, 1, 200))],
    ['limit_global_day', String(toInt(b.limit_global_day, 300, 1, 3000))], ['many_downloads', String(toInt(b.many_downloads, 5, 0, 100000))],
  ];
  await c.env.DB.batch(vals.map(([k, v]) => c.env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(k, v)));
  return c.json({ ok: true });
});

// ----- Álbumes -----
admin.post('/albums', async (c) => {
  const b = (await c.req.json().catch(() => null)) as any;
  const name = clampStr(b?.name, 80);
  if (!name) return bad(c, 'El álbum necesita un nombre.');
  const slug = slugify(clampStr(b?.slug, 80) || name) || `album-${Date.now()}`;
  try {
    const r = await c.env.DB.prepare('INSERT INTO albums (slug, name, description, name_en, description_en, sort) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(slug, name, clampStr(b?.description, 2000), clampStr(b?.name_en, 80), clampStr(b?.description_en, 2000), toInt(b?.sort, 0)).run();
    return c.json({ ok: true, id: r.meta.last_row_id });
  } catch { return bad(c, 'Ya existe un álbum con esa dirección (slug).'); }
});
admin.put('/albums/:id', async (c) => {
  const id = toInt(c.req.param('id'), 0, 1);
  const b = (await c.req.json().catch(() => null)) as any;
  const name = clampStr(b?.name, 80);
  if (!id || !name) return bad(c, 'Datos no válidos.');
  const slug = slugify(clampStr(b?.slug, 80) || name);
  try {
    await c.env.DB.prepare('UPDATE albums SET name = ?, slug = ?, description = ?, name_en = ?, description_en = ?, sort = ? WHERE id = ?')
      .bind(name, slug, clampStr(b?.description, 2000), clampStr(b?.name_en, 80), clampStr(b?.description_en, 2000), toInt(b?.sort, 0), id).run();
    return c.json({ ok: true });
  } catch { return bad(c, 'Ya existe un álbum con esa dirección (slug).'); }
});
admin.delete('/albums/:id', async (c) => {
  const id = toInt(c.req.param('id'), 0, 1);
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE photos SET album_id = NULL WHERE album_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM albums WHERE id = ?').bind(id),
  ]);
  return c.json({ ok: true });
});

// ----- Fotos -----
function readMeta(b: any) {
  const taken_at = clampStr(b?.taken_at, 10);
  return {
    title: clampStr(b?.title, 140), taken_at: dateOk(taken_at) ? taken_at : '', location: clampStr(b?.location, 140),
    description: clampStr(b?.description, 3000), title_en: clampStr(b?.title_en, 140), description_en: clampStr(b?.description_en, 3000), album_id: toInt(b?.album_id, 0, 0) || null,
    published: b?.published === false || b?.published === 0 ? 0 : 1, sort: toInt(b?.sort, 0),
  };
}

admin.post('/photos', async (c) => {
  const len = Number(c.req.header('content-length') || 0);
  if (len > 99 * 1024 * 1024) return bad(c, 'La foto es demasiado grande (máximo ~95 MB en total).', 413);
  let fd: FormData;
  try { fd = await c.req.formData(); } catch { return bad(c, 'No se pudo leer la subida.'); }
  let meta: any;
  try { meta = JSON.parse(String(fd.get('meta') || '{}')); } catch { return bad(c, 'Datos no válidos.'); }
  const m = readMeta(meta);
  const files: Record<string, File> = {};
  for (const [k, lim] of Object.entries(LIMITS)) {
    const f = fd.get(k);
    if (!(f instanceof File) || f.size === 0) return bad(c, `Falta el archivo: ${k}.`);
    if (f.size > lim.max) return bad(c, `El archivo ${k} es demasiado grande.`, 413);
    if (!lim.types.test(f.type || '')) return bad(c, `Tipo de archivo no permitido para ${k}.`);
    files[k] = f;
  }
  const id = randomToken(9).replace(/[^A-Za-z0-9]/g, 'x');
  const keys = {
    original: `priv/${id}/original.${EXT[files.original.type] || 'jpg'}`,
    wallpaper: `priv/${id}/wallpaper-9x16.jpg`,
    zip: `priv/${id}/foto.zip`,
    preview: `pub/${id}/preview.${files.preview.type === 'image/webp' ? 'webp' : 'jpg'}`,
    thumb: `pub/${id}/thumb.${files.thumb.type === 'image/webp' ? 'webp' : 'jpg'}`,
  };
  const put = (k: keyof typeof keys, type: string) => c.env.MEDIA.put(keys[k], files[k].stream(), { httpMetadata: { contentType: type } });
  try {
    await Promise.all([
      put('original', files.original.type), put('wallpaper', 'image/jpeg'), put('zip', 'application/zip'),
      put('preview', files.preview.type), put('thumb', files.thumb.type),
    ]);
  } catch (e) {
    console.error(e);
    await c.env.MEDIA.delete(Object.values(keys));
    return bad(c, 'No se pudo guardar la foto. Intenta de nuevo.', 500);
  }
  const r = await c.env.DB.prepare(`INSERT INTO photos (album_id, title, taken_at, location, description, title_en, description_en, preview_key, thumb_key, original_key, wallpaper_key, zip_key, zip_size, width, height, published, sort)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    m.album_id, m.title, m.taken_at, m.location, m.description, m.title_en, m.description_en, keys.preview, keys.thumb, keys.original, keys.wallpaper, keys.zip,
    files.zip.size, toInt(meta?.width, 0, 0, 100000), toInt(meta?.height, 0, 0, 100000), m.published, m.sort,
  ).run();
  return c.json({ ok: true, id: r.meta.last_row_id });
});

admin.put('/photos/:id', async (c) => {
  const id = toInt(c.req.param('id'), 0, 1);
  const b = (await c.req.json().catch(() => null)) as any;
  if (!id || !b) return bad(c, 'Datos no válidos.');
  const m = readMeta(b);
  await c.env.DB.prepare('UPDATE photos SET title = ?, taken_at = ?, location = ?, description = ?, title_en = ?, description_en = ?, album_id = ?, published = ?, sort = ? WHERE id = ?')
    .bind(m.title, m.taken_at, m.location, m.description, m.title_en, m.description_en, m.album_id, m.published, m.sort, id).run();
  return c.json({ ok: true });
});

admin.post('/photos/:id/reset-downloads', async (c) => {
  const id = toInt(c.req.param('id'), 0, 1);
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE photos SET downloads = 0 WHERE id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM photo_downloads WHERE photo_id = ?').bind(id),
  ]);
  return c.json({ ok: true });
});

admin.delete('/photos/:id', async (c) => {
  const id = toInt(c.req.param('id'), 0, 1);
  const p = await c.env.DB.prepare('SELECT * FROM photos WHERE id = ?').bind(id).first<Photo>();
  if (!p) return bad(c, 'La foto no existe.', 404);
  await c.env.MEDIA.delete([p.preview_key, p.thumb_key, p.original_key, p.wallpaper_key, p.zip_key]);
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM photo_downloads WHERE photo_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM download_links WHERE photo_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM photos WHERE id = ?').bind(id),
  ]);
  return c.json({ ok: true });
});

// ----- Suscriptores -----
admin.get('/subscribers', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT email, created_at FROM subscribers ORDER BY created_at DESC LIMIT 5000').all();
  return c.json({ ok: true, subscribers: results });
});
admin.delete('/subscribers', async (c) => {
  const b = (await c.req.json().catch(() => null)) as any;
  const email = normalizeEmail(b?.email);
  if (!email) return bad(c, 'Correo no válido.');
  await c.env.DB.prepare('DELETE FROM subscribers WHERE email = ?').bind(email).run();
  return c.json({ ok: true });
});

// Aviso a suscriptores por tandas (para no pasar los límites de Workers). El panel llama hasta terminar.
admin.post('/notify', async (c) => {
  const b = (await c.req.json().catch(() => null)) as any;
  const title = clampStr(b?.title, 140);
  const titleEn = clampStr(b?.title_en, 140) || title;
  const sec = SECTION_TEXT[clampStr(b?.section, 40)] ?? SECTION_TEXT.fotografia;
  const path = clampStr(b?.path, 200);
  if (!title || !/^\/[A-Za-z0-9\-/_#]*$/.test(path)) return bad(c, 'Escribe un título y una ruta del sitio (por ejemplo /fotografia).');
  const after = clampStr(b?.after, 254);
  const { results } = await c.env.DB.prepare('SELECT email, token, lang FROM subscribers WHERE email > ? ORDER BY email LIMIT 40').bind(after).all<{ email: string; token: string; lang: string }>();
  let sent = 0, failed = 0;
  for (const s of results) {
    try {
      const lang = isLang(s.lang) ? s.lang : 'es';
      const sep = path.includes('?') ? '&' : '?';
      await sendNotice(c.env, {
        to: s.email, lang, title: lang === 'en' ? titleEn : title, section: sec[lang].title,
        url: `${c.env.SITE_URL}${path}${path.includes('#') ? '' : `${sep}lang=${lang}`}`, unsubscribe: `${c.env.SITE_URL}/baja/${s.token}?lang=${lang}`,
      });
      sent++;
    } catch (e) { console.error(e); failed++; }
  }
  const next = results.length === 40 ? results[results.length - 1].email : null;
  return c.json({ ok: true, sent, failed, next });
});
