import { describe, expect, it } from 'vitest';
import { SITE } from '../src/config/site.ts';
import { URL_MENSAJES, vigencia } from '../src/lib/legales.ts';
import { esEnlaceExternoSeguro, urlAbsoluta } from '../src/lib/url.ts';

describe('vigencia de las páginas legales', () => {
  it('escribe la fecha en palabras', () => {
    expect(vigencia('2027-01-05')).toBe('Vale desde el 5 de enero de 2027.');
    expect(vigencia('2026-12-31')).toBe('Vale desde el 31 de diciembre de 2026.');
  });

  it('sin fecha lo dice, sin inventarla', () => {
    expect(vigencia(undefined)).toMatch(/^Vale desde el /);
  });

  it.each(['2026-02-30', '2026-13-01', '5/1/2027', '', '2027-1-5'])('rechaza «%s»', (fecha) => {
    expect(() => vigencia(fecha)).toThrow(/legalesDesde/);
  });
});

describe('enlaces de contacto', () => {
  it('van por https, al repositorio del sitio', () => {
    expect(esEnlaceExternoSeguro(URL_MENSAJES)).toBe(true);
    expect(SITE.repositorio).toMatch(/^https:\/\/github\.com\/[^/]+\/Cuaderno-Vivo$/);
  });
});

describe('urlAbsoluta', () => {
  it('completa una ruta del sitio con el origen publicado', () => {
    expect(urlAbsoluta(`${SITE.base}trabajos/`)).toBe(`${SITE.origin}${SITE.base}trabajos/`);
  });

  it.each(['/otro-repo/', 'https://example.com/', '//example.com/Cuaderno-Vivo/', '/'])(
    'rechaza «%s», que sale del sitio',
    (ruta) => {
      expect(() => urlAbsoluta(ruta)).toThrow(/fuera del sitio/);
    },
  );
});
