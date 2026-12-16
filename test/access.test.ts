import { describe, it, expect, beforeAll, vi } from 'vitest';
import { verifyAccess } from '../src/lib/access';

const TEAM = 'dino.cloudflareaccess.com';
const AUD = 'aud-123';
const env: any = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, ADMIN_EMAIL: 'admin@example.com' };
let keys: CryptoKeyPair;
let jwk: JsonWebKey;
const b64u = (b: ArrayBuffer | Uint8Array) => Buffer.from(b as any).toString('base64url');

async function sign(payload: object, kid = 'k1', k = keys.privateKey) {
  const h = b64u(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', kid })));
  const p = b64u(new TextEncoder().encode(JSON.stringify(payload)));
  const s = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', k, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${b64u(s)}`;
}
const req = (t?: string) => new Request('https://dinodichiara.com/admin', { headers: t ? { 'cf-access-jwt-assertion': t } : {} });
const good = () => ({ aud: [AUD], email: 'admin@example.com', exp: Math.floor(Date.now() / 1000) + 600, iss: `https://${TEAM}` });

beforeAll(async () => {
  keys = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  jwk = (await crypto.subtle.exportKey('jwk', keys.publicKey)) as JsonWebKey;
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1' }] })));
});

describe('Zero Trust en /admin', () => {
  it('acepta un token válido del correo de Dino', async () => {
    expect(await verifyAccess(req(await sign(good())), env)).toBe('admin@example.com');
  });
  it('rechaza sin token', async () => { expect(await verifyAccess(req(), env)).toBeNull(); });
  it('rechaza otro correo', async () => { expect(await verifyAccess(req(await sign({ ...good(), email: 'otro@example.com' })), env)).toBeNull(); });
  it('rechaza otra audiencia', async () => { expect(await verifyAccess(req(await sign({ ...good(), aud: ['x'] })), env)).toBeNull(); });
  it('rechaza token vencido', async () => { expect(await verifyAccess(req(await sign({ ...good(), exp: 1 })), env)).toBeNull(); });
  it('rechaza otro emisor', async () => { expect(await verifyAccess(req(await sign({ ...good(), iss: 'https://evil.cloudflareaccess.com' })), env)).toBeNull(); });
  it('rechaza firma falsa', async () => {
    const other = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
    expect(await verifyAccess(req(await sign(good(), 'k1', other.privateKey)), env)).toBeNull();
  });
  it('rechaza alg none', async () => {
    const t = await sign(good());
    const [, p] = t.split('.');
    const h = b64u(new TextEncoder().encode(JSON.stringify({ alg: 'none', kid: 'k1' })));
    expect(await verifyAccess(req(`${h}.${p}.`), env)).toBeNull();
  });
  it('el atajo de desarrollo no funciona si Zero Trust está configurado', async () => {
    expect(await verifyAccess(req(), { ...env, DEV_ADMIN_BYPASS: 'true' })).toBeNull();
  });
});
