// Tests del sitio construido (corren con `npm run test:dist`): el índice lateral
// de cada unidad lista sus secciones fijas con los modos de su sección y lleva al
// pie una lista vertical: «Índice del cuaderno», «← 0 · Antes de empezar» y
// «1.2 · Recursividad →», las dos últimas solo si existen (DESIGN.md §4.4).

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { etiquetas, leerTexto, listarArchivos } from '../../scripts/lib/dist.ts';
import { SECCIONES_UNIDAD } from '../../src/lib/secciones-unidad.ts';

const DIST = join(process.cwd(), 'dist');
if (!existsSync(DIST)) {
  throw new Error('No existe dist/: ejecuta `npm run build` antes de `npm run test:dist`.');
}

/** Páginas de unidad: las que tienen el índice de subtemas. */
const unidades = listarArchivos(DIST)
  .filter((a) => a.endsWith('.html'))
  .filter((a) => leerTexto(DIST, a).includes('class="unidad__subtemas"'));

/** El fragmento del HTML desde una etiqueta hasta el cierre indicado. */
function tramo(html: string, desde: string, hasta: string): string {
  const inicio = html.indexOf(desde);
  if (inicio === -1) return '';
  const fin = html.indexOf(hasta, inicio);
  return html.slice(inicio, fin === -1 ? undefined : fin);
}

describe('índice lateral de las unidades', () => {
  it('hay unidades (el test no corre en vacío)', () => {
    expect(unidades.length).toBeGreaterThanOrEqual(3);
  });

  describe.each(unidades)('%s', (pagina) => {
    const html = leerTexto(DIST, pagina);
    const todas = etiquetas(html);
    const indice = tramo(html, 'class="unidad__subtemas"', '</nav>');

    it('lista las secciones fijas con los modos de su sección', () => {
      const lista = tramo(indice, 'data-secciones', '</ul>');
      const items = etiquetas(lista).filter((e) => e.nombre === 'li');
      const enlaces = etiquetas(lista).filter((e) => e.nombre === 'a');
      expect(enlaces.map((a) => a.atributos.get('href'))).toEqual(
        SECCIONES_UNIDAD.map((s) => `#${s.id}`),
      );
      SECCIONES_UNIDAD.forEach((s, i) => {
        const seccion = todas.find((e) => e.nombre === 'section' && e.atributos.get('id') === s.id);
        expect(seccion, s.id).toBeDefined();
        expect(items[i]?.atributos.get('data-modos'), s.id).toBe(
          seccion?.atributos.get('data-modos'),
        );
      });
    });

    it('lleva al pie la lista entre unidades con el índice del cuaderno', () => {
      const fila = tramo(indice, 'data-entre', '</ul>');
      const marcas = etiquetas(fila);
      const enlaces = marcas.filter((e) => e.nombre === 'a');
      const hrefs = enlaces.map((a) => a.atributos.get('href') ?? '');
      // Una lista: cada enlace en su propio <li>, sin texto suelto entre ellos.
      expect(marcas.filter((e) => e.nombre === 'li')).toHaveLength(enlaces.length);
      // (El tramo empieza dentro de la etiqueta <ul …>: se quita su resto primero.)
      expect(
        fila
          .replace(/^[^>]*>/, '')
          .replace(/<li[\s\S]*?<\/li>/g, '')
          .replace(/<[^>]*>/g, '')
          .trim(),
      ).toBe('');
      // El índice del cuaderno va primero y es el de la materia de la página (…/materias/<slug>/abrir/).
      const materia = /materias\/([a-z0-9-]+)\//.exec(pagina.replaceAll('\\', '/'))?.[1];
      expect(materia, pagina).toBeDefined();
      expect(hrefs.filter((h) => h.endsWith(`/materias/${materia ?? ''}/abrir/`))).toHaveLength(1);
      expect(hrefs[0] ?? '', pagina).toMatch(new RegExp(`/materias/${materia ?? ''}/abrir/$`));
      // Orden: índice, anterior (si hay) y siguiente (si hay).
      const rels = enlaces.slice(1).map((a) => a.atributos.get('rel'));
      expect(rels).toEqual(['prev', 'next'].filter((r) => rels.includes(r)));
      // La anterior y la siguiente coinciden con las esquinas del final de la página.
      for (const rel of ['prev', 'next']) {
        const enFila = enlaces.find((a) => a.atributos.get('rel') === rel);
        const esquina = todas.find(
          (e) =>
            e.nombre === 'a' &&
            e.atributos.get('rel') === rel &&
            (e.atributos.get('class') ?? '').includes('esquina'),
        );
        // Si hay esquina, la fila también lleva ese enlace (y al revés).
        expect(enFila === undefined, rel).toBe(esquina === undefined);
        expect(enFila?.atributos.get('href'), rel).toBe(esquina?.atributos.get('href'));
        if (enFila !== undefined) {
          const nombre = enFila.atributos.get('aria-label') ?? '';
          expect(nombre, rel).toMatch(/^Unidad (anterior|siguiente): \S+ \S/);
          // Lo visible es «número · nombre» (con su flecha), y el nombre accesible lo contiene.
          const inicio = fila.indexOf(`rel="${rel}"`);
          const visible = fila
            .slice(inicio, fila.indexOf('</a>', inicio))
            .replace(/^[^>]*>/, '')
            // Flechas y «·» son decorativos (aria-hidden): fuera de la comparación.
            .replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, ' ')
            .replace(/<[^>]*>/g, '')
            .replace(/\s+/g, ' ')
            .trim();
          expect(nombre.replace(/^Unidad (anterior|siguiente): /, ''), rel).toBe(visible);
        }
      }
    });
  });
});
