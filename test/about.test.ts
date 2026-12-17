import { describe, it, expect } from 'vitest';
import { aboutPage, ABOUT_SUBTITLE } from '../src/views/pages';
import { SECTIONS } from '../src/types';

const env = { SITE_URL: 'https://dinodichiara.com', SITE_NAME: 'Dino' } as any;

describe('about me', () => {
  it('está activa', () => {
    expect(SECTIONS.find((s) => s.slug === 'about')?.built).toBe(true);
  });
  it('muestra el texto de Dino tal cual en ambos idiomas', () => {
    for (const lang of ['es', 'en'] as const) {
      const html = aboutPage(env, lang);
      expect(html).toContain(`<h2 class="subtitle">${ABOUT_SUBTITLE}</h2>`);
      expect(html).not.toContain('construcción');
      expect(html).not.toContain('under construction');
    }
  });
});
