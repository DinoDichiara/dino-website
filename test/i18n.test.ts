import { describe, it, expect } from 'vitest';
import { fromAcceptLanguage, pickLang, fmtDateL, pick, T } from '../src/i18n';

describe('idioma', () => {
  it('usa el idioma del dispositivo', () => {
    expect(fromAcceptLanguage('es-CL,es;q=0.9,en;q=0.8')).toBe('es');
    expect(fromAcceptLanguage('en-US,en;q=0.9,es;q=0.8')).toBe('en');
    expect(fromAcceptLanguage('fr-FR,fr;q=0.9')).toBe('en');
    expect(fromAcceptLanguage('fr-FR,es;q=0.5,en;q=0.4')).toBe('es');
    expect(fromAcceptLanguage('en;q=0.2,es;q=0.9')).toBe('es');
    expect(fromAcceptLanguage('')).toBe('en');
    expect(fromAcceptLanguage(null)).toBe('en');
  });
  it('la elección del visitante gana al dispositivo', () => {
    expect(pickLang(null, 'a=1; lang=en', 'es-ES')).toBe('en');
    expect(pickLang('es', 'lang=en', 'en-US')).toBe('es');
    expect(pickLang('xx', 'lang=zz', 'es')).toBe('es');
    expect(pickLang(null, 'notlang=en', 'es')).toBe('es');
  });
  it('formatea fechas en ambos idiomas', () => {
    expect(fmtDateL('2025-12-01', 'es')).toBe('1 de diciembre de 2025');
    expect(fmtDateL('2025-12-01', 'en')).toBe('December 1, 2025');
  });
  it('usa el texto en inglés solo si existe', () => {
    expect(pick('en', 'Hola', 'Hello')).toBe('Hello');
    expect(pick('en', 'Hola', ' ')).toBe('Hola');
    expect(pick('es', 'Hola', 'Hello')).toBe('Hola');
  });
  it('ambos idiomas tienen los mismos textos', () => {
    expect(Object.keys(T.en).sort()).toEqual(Object.keys(T.es).sort());
    for (const v of Object.values(T.en)) expect(v.trim()).not.toBe('');
  });
});
