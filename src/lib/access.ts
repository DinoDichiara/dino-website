import type { Env } from '../types';

// Verifica el token de Cloudflare Zero Trust (Access) además de la regla de Access.
// Así, aunque alguien llegue al Worker sin pasar por Access, /admin sigue cerrado.
interface Jwk { kid: string; kty: string; n: string; e: string; alg?: string }
let certCache: { at: number; keys: Jwk[] } | null = null;

function b64urlDecode(s: string): Uint8Array<ArrayBuffer> {
  const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function getKeys(team: string): Promise<Jwk[]> {
  if (certCache && Date.now() - certCache.at < 10 * 60_000) return certCache.keys;
  const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error('certs');
  const j = (await r.json()) as { keys: Jwk[] };
  certCache = { at: Date.now(), keys: j.keys };
  return j.keys;
}

export async function verifyAccess(req: Request, env: Env): Promise<string | null> {
  if (env.DEV_ADMIN_BYPASS === 'true') {
    // Solo para desarrollo local (la variable vive en .dev.vars, que no se sube).
    // Doble seguro: si Zero Trust ya está configurado (producción), el atajo no funciona nunca.
    const unconfigured = !env.ACCESS_AUD || env.ACCESS_AUD.startsWith('REEMPLAZAR');
    return unconfigured ? env.ADMIN_EMAIL : null;
  }
  const token = req.headers.get('cf-access-jwt-assertion');
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || env.ACCESS_AUD.startsWith('REEMPLAZAR')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
    if (header.alg !== 'RS256') return null;
    const jwk = (await getKeys(env.ACCESS_TEAM_DOMAIN)).find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlDecode(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    if (!ok) return null;
    const now = Math.floor(Date.now() / 1000);
    const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!aud.includes(env.ACCESS_AUD)) return null;
    if (typeof payload.exp !== 'number' || payload.exp < now) return null;
    if (payload.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return null;
    const email = String(payload.email || '').toLowerCase();
    if (email !== env.ADMIN_EMAIL.toLowerCase()) return null;
    return email;
  } catch {
    return null;
  }
}
