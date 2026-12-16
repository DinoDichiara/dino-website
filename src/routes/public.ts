import { Hono } from 'hono';
import type { Album, AppEnv, Photo } from '../types';
import { SECTIONS } from '../types';
import { clampStr, clientIp, getSettings, hashWithSalt, normalizeEmail, randomToken, toInt } from '../lib/util';
import { sendPhotoMail } from '../lib/mail';
import { constructionPage, homePage, messagePage, photoPage, toPublic } from '../views/pages';

export const pub = new Hono<AppEnv>();

const MAX_ATTACH = 20 * 1024 * 1024; // el correo admite 25 MiB en total; dejamos margen

pub.get('/', async (c) => {
  const [s, latest] = await Promise.all([
    getSettings(c.env),
    c.env.DB.prepare('SELECT * FROM photos WHERE published = 1 ORDER BY created_at DESC, id DESC LIMIT 6').all<Photo>(),
  ]);
  return c.html(homePage(c.env, s, latest.results));
});

async function gallery(c: any, albumSlug: string | null) {
  const env = c.env;
  const [albums, photos, s] = await Promise.all([
    env.DB.prepare('SELECT id, slug, name, description, sort FROM albums ORDER BY sort, name').all(),
    env.DB.prepare('SELECT * FROM photos WHERE published = 1 ORDER BY sort, taken_at DESC, id DESC').all(),
    getSettings(env),
  ]);
  const list = (albums.results as Album[]);
  const current = albumSlug ? list.find((a) => a.slug === albumSlug) ?? null : null;
  if (albumSlug && !current) return c.notFound();
  return c.html(photoPage(env, {
    albums: list, photos: (photos.results as Photo[]).map(toPublic), current,
    many: toInt(s.many_downloads, 5, 0), turnstile: env.TURNSTILE_SITE_KEY || '',
  }));
}
pub.get('/fotografia', (c) => gallery(c, null));
pub.get('/fotografia/album/:slug', (c) => gallery(c, c.req.param('slug').slice(0, 100)));

// Secciones aún no terminadas: cartel de "en construcción" para la ruta y todo lo que cuelgue de ella
for (const s of SECTIONS.filter((x) => !x.built)) {
  const h = (c: any) => c.html(constructionPage(c.env, s, s.path));
  pub.get(s.path, h);
  pub.get(`${s.path}/*`, h);
}

// Imágenes públicas (solo vistas previas). Los originales nunca se sirven directamente.
pub.get('/media/*', async (c) => {
  const key = decodeURIComponent(c.req.path.slice('/media/'.length));
  if (!key.startsWith('pub/') || key.includes('..') || key.length > 300) return c.notFound();
  const cache = (caches as unknown as { default: Cache }).default;
  const hit = await cache.match(c.req.raw);
  if (hit) return new Response(hit.body, hit); // copia con cabeceras editables
  const obj = await c.env.MEDIA.get(key);
  if (!obj) return c.notFound();
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('etag', obj.httpEtag);
  headers.set('cache-control', 'public, max-age=31536000, immutable');
  headers.set('x-content-type-options', 'nosniff');
  const res = new Response(obj.body, { headers });
  c.executionCtx.waitUntil(cache.put(c.req.raw, res.clone()));
  return res;
});

const fail = (c: any, status: number, error: string) => c.json({ ok: false, error }, status);

pub.post('/api/download', async (c) => {
  const env = c.env;
  const len = Number(c.req.header('content-length') || 0);
  if (!len || len > 4096) return fail(c, 413, 'Solicitud no válida.');
  if (!(c.req.header('content-type') || '').includes('application/json')) return fail(c, 415, 'Solicitud no válida.');
  let body: any;
  try { body = JSON.parse(await c.req.text()); } catch { return fail(c, 400, 'Solicitud no válida.'); }
  if (!body || typeof body !== 'object') return fail(c, 400, 'Solicitud no válida.');

  // Trampa para bots: si el campo oculto viene lleno, respondemos "ok" sin hacer nada
  if (clampStr(body.website, 200)) return c.json({ ok: true, message: 'Listo. Revisa tu correo.' });

  const email = normalizeEmail(body.email);
  if (!email) return fail(c, 400, 'Escribe un correo electrónico válido.');
  const photoId = toInt(body.photoId, 0, 0);
  if (!photoId) return fail(c, 400, 'Fotografía no válida.');

  const ip = clientIp(c.req.raw);
  if (env.RL) {
    const { success } = await env.RL.limit({ key: `dl:${ip}` });
    if (!success) return fail(c, 429, 'Demasiadas solicitudes. Intenta de nuevo en un minuto.');
  }

  if (env.TURNSTILE_SECRET) {
    const token = clampStr(body.turnstile, 2048);
    if (!token) return fail(c, 400, 'Completa la verificación antes de enviar.');
    const form = new FormData();
    form.append('secret', env.TURNSTILE_SECRET);
    form.append('response', token);
    form.append('remoteip', ip);
    const v = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const vr = (await v.json().catch(() => ({}))) as { success?: boolean };
    if (!vr.success) return fail(c, 400, 'No pudimos verificar que eres una persona. Recarga la página e intenta otra vez.');
  }

  const photo = await env.DB.prepare('SELECT * FROM photos WHERE id = ? AND published = 1').bind(photoId).first<Photo>();
  if (!photo) return fail(c, 404, 'Esa fotografía ya no está disponible.');

  const s = await getSettings(env);
  const [ipHash, emailHash] = await Promise.all([hashWithSalt(env, ip), hashWithSalt(env, email)]);

  // Si ya se le envió esta misma foto en las últimas 24 h, no se reenvía
  const dup = await env.DB.prepare(
    "SELECT 1 FROM download_requests WHERE email_hash = ? AND photo_id = ? AND status = 'sent' AND created_at > datetime('now','-1 day') LIMIT 1",
  ).bind(emailHash, photoId).first();
  if (dup) return c.json({ ok: true, message: 'Ya te enviamos esta foto hace poco. Revisa tu bandeja de entrada o la carpeta de spam.', downloads: photo.downloads });

  // Se registra primero y luego se cuenta, para que solicitudes simultáneas no se salten los límites
  const ins = await env.DB.prepare("INSERT INTO download_requests (photo_id, email_hash, ip_hash, status) VALUES (?, ?, ?, 'pending')")
    .bind(photoId, emailHash, ipHash).run();
  const reqId = ins.meta.last_row_id;
  const setStatus = (st: string) => env.DB.prepare('UPDATE download_requests SET status = ? WHERE id = ?').bind(st, reqId).run();

  const [byIp, byEmail, global] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS n FROM download_requests WHERE ip_hash = ? AND status IN ('pending','sent') AND created_at > datetime('now','-1 hour')").bind(ipHash),
    env.DB.prepare("SELECT COUNT(*) AS n FROM download_requests WHERE email_hash = ? AND status IN ('pending','sent') AND created_at > datetime('now','-1 day')").bind(emailHash),
    env.DB.prepare("SELECT COUNT(*) AS n FROM download_requests WHERE status IN ('pending','sent') AND created_at > datetime('now','-1 day')"),
  ]);
  const n = (r: any) => (r.results?.[0]?.n as number) ?? 0;
  if (n(byIp) > toInt(s.limit_ip_hour, 5, 1)) { await setStatus('limited'); return fail(c, 429, 'Has pedido varias fotos seguidas. Intenta de nuevo en una hora.'); }
  if (n(byEmail) > toInt(s.limit_email_day, 10, 1)) { await setStatus('limited'); return fail(c, 429, 'Este correo alcanzó el límite de descargas de hoy. Intenta mañana.'); }
  if (n(global) > toInt(s.limit_global_day, 300, 1)) { await setStatus('limited'); return fail(c, 503, 'Hoy hubo muchísimas descargas. Intenta de nuevo mañana.'); }

  let unsubscribe: string | undefined;
  if (body.subscribe === true) {
    const token = randomToken();
    await env.DB.prepare('INSERT OR IGNORE INTO subscribers (email, token) VALUES (?, ?)').bind(email, token).run();
    const sub = await env.DB.prepare('SELECT token FROM subscribers WHERE email = ?').bind(email).first<{ token: string }>();
    if (sub) unsubscribe = `${env.SITE_URL}/baja/${sub.token}`;
  }

  try {
    const title = photo.title || `Fotografía ${photo.id}`;
    const fileBase = (photo.title || `foto-${photo.id}`).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9-]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || `foto-${photo.id}`;
    if (photo.zip_size > 0 && photo.zip_size <= MAX_ATTACH) {
      const obj = await env.MEDIA.get(photo.zip_key);
      if (!obj) throw new Error('zip');
      await sendPhotoMail(env, { to: email, photoTitle: title, zip: { data: await obj.arrayBuffer(), name: `${fileBase}.zip` }, unsubscribe });
    } else {
      const token = randomToken(32);
      await env.DB.prepare("INSERT INTO download_links (token, photo_id, expires_at) VALUES (?, ?, datetime('now','+7 days'))").bind(token, photoId).run();
      await sendPhotoMail(env, { to: email, photoTitle: title, link: `${env.SITE_URL}/d/${token}`, unsubscribe });
    }
  } catch (e) {
    console.error('envío fallido', e);
    await setStatus('failed');
    return fail(c, 502, 'No pudimos enviar el correo en este momento. Intenta de nuevo más tarde.');
  }

  await setStatus('sent');
  // El contador sube una sola vez por persona y foto
  const first = await env.DB.prepare('INSERT OR IGNORE INTO photo_downloads (photo_id, email_hash) VALUES (?, ?)').bind(photoId, emailHash).run();
  let downloads = photo.downloads;
  if (first.meta.changes > 0) {
    const r = await env.DB.prepare('UPDATE photos SET downloads = downloads + 1 WHERE id = ? RETURNING downloads').bind(photoId).first<{ downloads: number }>();
    downloads = r?.downloads ?? downloads + 1;
  }
  return c.json({ ok: true, message: '¡Listo! Te envié la foto. Revisa tu correo (y la carpeta de spam por si acaso).', downloads });
});

// Descarga por enlace (para archivos que no caben en el correo): caduca en 7 días y admite 5 usos
pub.get('/d/:token', async (c) => {
  const token = c.req.param('token');
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return c.notFound();
  const link = await c.env.DB.prepare(
    "UPDATE download_links SET uses = uses + 1 WHERE token = ? AND expires_at > datetime('now') AND uses < 5 RETURNING photo_id",
  ).bind(token).first<{ photo_id: number }>();
  if (!link) return c.html(messagePage(c.env, 'Enlace vencido', 'Este enlace de descarga ya no es válido. Puedes pedir la foto otra vez desde la sección de Fotografía.'), 410);
  const photo = await c.env.DB.prepare('SELECT zip_key, title, id FROM photos WHERE id = ?').bind(link.photo_id).first<Photo>();
  const obj = photo ? await c.env.MEDIA.get(photo.zip_key) : null;
  if (!photo || !obj) return c.notFound();
  const name = (photo.title || `foto-${photo.id}`).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9-]+/g, '-').slice(0, 60) || 'foto';
  return new Response(obj.body, {
    headers: {
      'content-type': 'application/zip', 'content-disposition': `attachment; filename="${name}.zip"`,
      'content-length': String(obj.size), 'cache-control': 'private, no-store',
    },
  });
});

// Darse de baja: GET muestra confirmación (los lectores de correo abren enlaces solos), POST la ejecuta
pub.get('/baja/:token', async (c) => {
  const token = c.req.param('token');
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return c.notFound();
  const { layout } = await import('../views/layout');
  return c.html(layout(c.env, {
    title: 'Darme de baja', path: '/',
    body: `<section class="construct"><div class="wrap"><form class="sign" method="post" action="/baja/${token}">
      <h1>¿Dejar de recibir avisos?</h1><p>Ya no te enviaré correos cuando publique algo nuevo.</p>
      <button class="btn" type="submit">Sí, darme de baja</button></form></div></section>`,
  }));
});
pub.post('/baja/:token', async (c) => {
  const token = c.req.param('token');
  if (/^[A-Za-z0-9_-]{20,64}$/.test(token)) await c.env.DB.prepare('DELETE FROM subscribers WHERE token = ?').bind(token).run();
  return c.html(messagePage(c.env, 'Listo', 'Te diste de baja. No recibirás más avisos.'));
});
