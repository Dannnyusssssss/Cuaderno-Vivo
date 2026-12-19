// Tests del sitio construido (corren con `npm run test:dist`): los bloques de
// código escritos en el Markdown/MDX de las unidades llevan color con las clases
// del tokenizador (plugin codigo-cpp), sin style, y solo con los lenguajes admitidos.

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { etiquetas, leerTexto, listarArchivos } from '../../scripts/lib/dist.ts';
import { LENGUAJES_CODIGO, lenguajeDeClase } from '../../src/integraciones/codigo-cpp.ts';
import { CLASE_TOKEN } from '../../src/lib/tokenizador-cpp.ts';

const DIST = join(process.cwd(), 'dist');
if (!existsSync(DIST)) {
  throw new Error('No existe dist/: ejecuta `npm run build` antes de `npm run test:dist`.');
}

const CLASES = new Set<string>(Object.values(CLASE_TOKEN));

interface BloqueMarkdown {
  readonly pagina: string;
  readonly lenguaje: string;
  readonly html: string;
}

/** Los <code class="language-…"> del sitio (los del Markdown; los componentes no usan esa clase). */
function bloquesMarkdown(): BloqueMarkdown[] {
  const bloques: BloqueMarkdown[] = [];
  for (const pagina of listarArchivos(DIST).filter((a) => a.endsWith('.html'))) {
    const html = leerTexto(DIST, pagina);
    for (const e of etiquetas(html)) {
      if (e.nombre !== 'code') continue;
      const lenguaje = lenguajeDeClase(e.atributos.get('class') ?? '');
      if (lenguaje === null) continue;
      const fin = html.indexOf('</code>', e.posicion);
      bloques.push({
        pagina,
        lenguaje,
        html: html.slice(e.posicion, fin === -1 ? undefined : fin),
      });
    }
  }
  return bloques;
}

const bloques = bloquesMarkdown();
const cpp = bloques.filter((b) => b.lenguaje === 'cpp');

/** Las tablas del Markdown: las de los componentes llevan clase. */
const tablas = listarArchivos(DIST)
  .filter((a) => a.endsWith('.html'))
  .flatMap((pagina) =>
    etiquetas(leerTexto(DIST, pagina))
      .filter((e) => e.nombre === 'table' && !e.atributos.has('class'))
      .map((e) => ({ pagina, tabindex: e.atributos.get('tabindex') })),
  );

describe('cajas del Markdown que se desplazan por dentro', () => {
  it('las tablas reciben el foco del teclado', () => {
    expect(tablas.length).toBeGreaterThanOrEqual(40);
    expect(tablas.filter((t) => t.tabindex !== '0')).toEqual([]);
  });

  it('los bloques de código también, con papel y nombre', () => {
    const pres = new Set(bloques.map((b) => b.pagina)).values().flatMap((pagina) => {
      const todas = etiquetas(leerTexto(DIST, pagina));
      return todas.filter((e, i) => {
        const hijo = todas[i + 1];
        return (
          e.nombre === 'pre' &&
          hijo?.nombre === 'code' &&
          lenguajeDeClase(hijo.atributos.get('class') ?? '') !== null
        );
      });
    });
    const atributos = [...pres].map((e) =>
      ['tabindex', 'role', 'aria-label'].map((a) => e.atributos.get(a)),
    );
    expect(atributos).toEqual(bloques.map(() => ['0', 'group', 'Código']));
  });

  it('ningún <pre> lleva nombre sin un papel que lo admita', () => {
    const sinPapel = listarArchivos(DIST)
      .filter((a) => a.endsWith('.html'))
      .flatMap((pagina) => etiquetas(leerTexto(DIST, pagina)))
      .filter(
        (e) => e.nombre === 'pre' && e.atributos.has('aria-label') && !e.atributos.has('role'),
      );
    expect(sinPapel.map((e) => e.atributos.get('aria-label'))).toEqual([]);
  });
});

describe('bloques de código del Markdown', () => {
  it('hay bloques cpp en las unidades (el test no corre en vacío)', () => {
    expect(cpp.length).toBeGreaterThanOrEqual(8);
  });

  it('solo llevan los lenguajes admitidos', () => {
    const otros = bloques.filter(
      (b) => !(LENGUAJES_CODIGO as readonly string[]).includes(b.lenguaje),
    );
    expect(otros.map((b) => `${b.pagina}: ${b.lenguaje}`)).toEqual([]);
  });

  it('cada bloque cpp tiene color con las clases del tokenizador y sin style', () => {
    for (const b of cpp) {
      const clases = [...b.html.matchAll(/<span class="([^"]*)"/g)].map((m) => m[1] ?? '');
      expect(clases.length, b.pagina).toBeGreaterThan(0);
      for (const c of clases) expect(CLASES.has(c), `${b.pagina}: ${c}`).toBe(true);
      expect(b.html, b.pagina).not.toMatch(/\sstyle=/);
    }
  });
});
