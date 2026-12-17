import { describe, it, expect } from 'vitest';
import app from '../src/index';
import { SECTIONS, VISIBLE_SECTIONS } from '../src/types';
import { aboutPage, notFoundPage } from '../src/views/pages';

const db = {
  prepare: () => ({
    bind() { return this; },
    all: async () => ({ results: [] }),
    first: async () => null,
    run: async () => ({}),
  }),
};
const env = { SITE_URL: 'https://dinodichiara.com', SITE_NAME: 'Dino', DB: db } as any;
const ctx = { waitUntil() {}, passThroughOnException() {} } as any;
const get = (path: string) => app.fetch(new Request(`https://dinodichiara.com${path}`), env, ctx);
const HIDDEN = ['/cars', '/proyectos-tech'];

describe('secciones ocultas (Cars y Proyectos tech)', () => {
  it('están marcadas como ocultas', () => {
    for (const slug of ['cars', 'proyectos']) expect(SECTIONS.find((s) => s.slug === slug)?.hidden).toBe(true);
    expect(VISIBLE_SECTIONS.map((s) => s.path)).not.toContain('/cars');
  });

  it('sus rutas dan 404, no "en construcción"', async () => {
    for (const p of [...HIDDEN, '/cars/algo', '/proyectos-tech/x']) {
      const res = await get(p);
      expect(res.status, p).toBe(404);
    }
  });

  it('no aparecen en menú, pie ni páginas, en ningún idioma', () => {
    for (const lang of ['es', 'en'] as const) {
      for (const html of [aboutPage(env, lang), notFoundPage(env, lang, '/x')]) {
        for (const p of HIDDEN) expect(html).not.toContain(`href="${p}"`);
        expect(html).not.toMatch(/Proyectos tech|Tech projects|>Cars</);
      }
    }
  });

  it('no aparecen en el home (tarjetas Explora ni textos)', async () => {
    for (const lang of ['es', 'en']) {
      const html = await (await get(`/?lang=${lang}`)).text();
      for (const p of HIDDEN) expect(html).not.toContain(`href="${p}"`);
      expect(html).not.toMatch(/autos|cars|Proyectos tech|Tech projects/i);
    }
  });

  it('no aparecen en el sitemap', async () => {
    const xml = await (await get('/sitemap.xml')).text();
    expect(xml).toContain('/fotografia');
    for (const p of HIDDEN) expect(xml).not.toContain(p);
  });

  it('las otras secciones sin terminar siguen en construcción', async () => {
    const res = await get('/videos');
    expect(res.status).toBe(200);
  });
});
