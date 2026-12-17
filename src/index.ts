import { Hono } from 'hono';
import type { AppEnv, Env } from './types';
import { verifyAccess } from './lib/access';
import { pub } from './routes/public';
import { admin } from './routes/admin';
import { adminPage } from './views/admin';
import { notFoundPage, messagePage } from './views/pages';
import { pickLang, t } from './i18n';

const app = new Hono<AppEnv>();

// Cabeceras de seguridad para todas las respuestas del Worker
app.use('*', async (c, next) => {
  await next();
  const h = c.res.headers;
  const isAdmin = c.req.path.startsWith('/admin');
  h.set('content-security-policy', [
    "default-src 'self'",
    "script-src 'self' https://challenges.cloudflare.com",
    "style-src 'self'",
    `img-src 'self' data:${isAdmin ? ' blob:' : ''}`,
    "font-src 'self'",
    "connect-src 'self'",
    'frame-src https://challenges.cloudflare.com',
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; '));
  h.set('x-content-type-options', 'nosniff');
  h.set('referrer-policy', 'strict-origin-when-cross-origin');
  h.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  h.set('strict-transport-security', 'max-age=31536000; includeSubDomains');
  h.set('cross-origin-opener-policy', 'same-origin');
  if (!h.has('cache-control') && (c.res.headers.get('content-type') || '').includes('text/html')) h.set('cache-control', 'no-cache');
  if (isAdmin || c.req.path.startsWith('/api/admin')) h.set('cache-control', 'no-store');
});

// www → dominio principal
app.use('*', async (c, next) => {
  const u = new URL(c.req.url);
  if (u.hostname.startsWith('www.')) {
    u.hostname = u.hostname.slice(4);
    return c.redirect(u.toString(), 301);
  }
  await next();
});

// Idioma: ?lang= (y se recuerda en una cookie), cookie, o el idioma del dispositivo
app.use('*', async (c, next) => {
  const q = c.req.query('lang');
  const lang = pickLang(q, c.req.header('cookie'), c.req.header('accept-language'));
  c.set('lang', lang);
  await next();
  if (q === lang) c.res.headers.append('set-cookie', `lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`);
  c.res.headers.append('vary', 'Accept-Language, Cookie');
});

// Zona de administración: Zero Trust + verificación del token en el propio Worker
const guard = async (c: any, next: any) => {
  const email = await verifyAccess(c.req.raw, c.env);
  if (!email) return c.req.path.startsWith('/api/') ? c.json({ ok: false, error: 'No autorizado.' }, 403) : c.html(messagePage(c.env, c.get('lang'), t(c.get('lang')).restrictedTitle, t(c.get('lang')).restrictedText), 403);
  c.set('adminEmail', email);
  // Protección extra contra peticiones de otros sitios (CSRF)
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
    const origin = c.req.header('origin');
    const self = new URL(c.req.url).origin;
    if ((origin && origin !== self) || c.req.header('x-dino-admin') !== '1') return c.json({ ok: false, error: 'Origen no permitido.' }, 403);
  }
  await next();
};
app.use('/admin', guard);
app.use('/admin/*', guard);
app.use('/api/admin/*', guard);

app.get('/admin', (c) => c.html(adminPage(c.get('adminEmail'))));
app.get('/admin/*', (c) => c.html(adminPage(c.get('adminEmail'))));
app.route('/api/admin', admin);
app.route('/', pub);

app.get('/robots.txt', (c) => c.text(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /d/\nDisallow: /baja/\nSitemap: ${c.env.SITE_URL}/sitemap.xml\n`));
app.get('/sitemap.xml', async (c) => {
  const { VISIBLE_SECTIONS } = await import('./types');
  const albums = await c.env.DB.prepare('SELECT slug FROM albums').all<{ slug: string }>();
  const paths = VISIBLE_SECTIONS.map((s) => s.path).concat(albums.results.map((a) => `/fotografia/album/${a.slug}`));
  const urls = paths.flatMap((u) => ['es', 'en'].map((l) => `${encodeURI(u)}?lang=${l}`));
  return c.body(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${c.env.SITE_URL}${u}</loc></url>`).join('')}</urlset>`, 200, { 'content-type': 'application/xml' });
});

app.notFound((c) => c.html(notFoundPage(c.env, c.get('lang') || 'es', c.req.path), 404));
app.onError((err, c) => {
  console.error(err);
  const L = t(c.get('lang') || 'es');
  if (c.req.path.startsWith('/api/')) return c.json({ ok: false, error: L.internal }, 500);
  return c.html(messagePage(c.env, c.get('lang') || 'es', L.errorTitle, L.errorText), 500);
});

export default {
  fetch: app.fetch,
  // Limpieza diaria de registros viejos
  async scheduled(_e: ScheduledController, env: Env) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM download_requests WHERE created_at < datetime('now','-30 days')"),
      env.DB.prepare("DELETE FROM download_links WHERE expires_at < datetime('now')"),
    ]);
  },
} satisfies ExportedHandler<Env>;
