import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE } from '../src/config/site.ts';
import { URL_MENSAJES, vigencia } from '../src/lib/legales.ts';
import { esEnlaceExternoSeguro, urlAbsoluta } from '../src/lib/url.ts';

describe('vigencia de las páginas legales', () => {
  it('escribe la fecha en palabras', () => {
    expect(vigencia('2027-01-05')).toBe('Vale desde el 5 de enero de 2027.');
    expect(vigencia('2026-12-31')).toBe('Vale desde el 31 de diciembre de 2026.');
  });

  it.each(['2026-02-30', '2026-13-01', '5/1/2027', '', '2027-1-5'])('rechaza «%s»', (fecha) => {
    expect(() => vigencia(fecha)).toThrow(/no es una fecha/);
  });

  it('el sitio publicado lleva su fecha real, no la frase sin fecha', () => {
    expect(SITE.legalesDesde).toBe('2026-12-19');
    expect(vigencia()).toBe('Vale desde el 19 de diciembre de 2026.');
  });

  it('los Términos llevan su propia fecha, la de su último cambio', () => {
    expect(SITE.terminosDesde).toBe('2026-12-24');
    expect(vigencia(SITE.terminosDesde)).toBe('Vale desde el 24 de diciembre de 2026.');
  });
});

// El permiso de estudio se escribe en cuatro sitios: los cuatro tienen que nombrar lo mismo.
describe('permiso para los archivos descargables', () => {
  const parrafo = (archivo: string, marca: RegExp): string => {
    const partes = readFileSync(join(process.cwd(), archivo), 'utf8')
      .split(/\r?\n\s*\r?\n|<\/?li>/)
      .map((p) => p.replace(/\s+/g, ' ').trim())
      .filter((p) => marca.test(p));
    expect(partes, `${archivo}: un solo párrafo con el permiso`).toHaveLength(1);
    return partes[0] ?? '';
  };
  it.each(['LICENSE', 'README.md', 'docs/LICENSES.md', 'src/pages/terminos/index.astro'])(
    '%s: C++, R y CSV, solo para estudio personal',
    (archivo) => {
      const texto = parrafo(archivo, /estudio personal.*(?:C\+\+|csv)|C\+\+.*estudio\s+personal/i);
      expect(texto).toMatch(/C\+\+/);
      expect(texto).toMatch(/scripts de R\b/);
      expect(texto).toMatch(/csv/i);
    },
  );

  it.each([
    ['LICENSE', /No se pueden redistribuir ni volver a publicar, ni tal cual ni modificados/],
    ['README.md', /sin redistribuirlos/],
    ['docs/LICENSES.md', /sin redistribuir/],
    [
      'src/pages/terminos/index.astro',
      /Volver a publicar o repartir los archivos descargados, tal cual o modificados/,
    ],
  ])('%s: no se pueden redistribuir', (archivo, prohibicion) => {
    const texto = readFileSync(join(process.cwd(), archivo), 'utf8').replace(/\s+/g, ' ');
    expect(texto).toMatch(prohibicion);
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
