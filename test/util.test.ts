import { describe, it, expect } from 'vitest';
import { esc, normalizeEmail, slugify, fmtDate } from '../src/lib/util';

describe('utilidades', () => {
  it('escapa HTML', () => expect(esc(`<a href="x">'&`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;'));
  it('valida correos', () => {
    expect(normalizeEmail(' Ana@Ejemplo.COM ')).toBe('ana@ejemplo.com');
    for (const bad of ['a', 'a@b', 'a@@b.com', 'a b@c.com', 'x'.repeat(300) + '@a.com', 'a..b@c.com', 123, null]) expect(normalizeEmail(bad)).toBeNull();
  });
  it('crea slugs', () => expect(slugify('Atardeceres en Viña del Mar!')).toBe('atardeceres-en-vina-del-mar'));
  it('formatea fechas', () => expect(fmtDate('2025-12-01')).toBe('1 de diciembre de 2025'));
});
