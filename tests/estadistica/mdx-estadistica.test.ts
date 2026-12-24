// Registro MDX de Estadística: su mapa tiene los nombres comunes y los suyos; el
// plugin de MDX cerrado admite los de Estadística solo en su contenido; y la
// unidad de prueba compila y se pinta con su mapa (con el ejercicio de prueba de
// tests/fixtures/r-ejercicios), sin estilos en línea.

import { getContainerRenderer } from '@astrojs/mdx/container-renderer';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { etiquetas } from '../../scripts/lib/dist.ts';
import { componentesMdx } from '../../src/components/mdx.ts';
import { componentesMdxEstadistica } from '../../src/components/estadistica/mdx.ts';
import { COMPONENTES_MDX, COMPONENTES_MDX_ESTADISTICA } from '../../src/config/mdx.ts';
import {
  permitidosPara,
  revisarArbolMdx,
  type NodoMdx,
} from '../../src/integraciones/mdx-cerrado.ts';

const original = process.cwd();
afterEach(() => {
  process.chdir(original);
});

const raiz = join(import.meta.dirname, '..', '..');
const url = (ruta: string) => pathToFileURL(join(raiz, ruta));
const conMat: NodoMdx = {
  type: 'root',
  children: [{ type: 'mdxJsxFlowElement', name: 'Mat', attributes: [] }],
};

describe('registro de Estadística', () => {
  it('su mapa tiene exactamente los nombres comunes y los suyos; el común no cambia', () => {
    expect(Object.keys(componentesMdxEstadistica).sort()).toEqual(
      [...COMPONENTES_MDX, ...COMPONENTES_MDX_ESTADISTICA].sort(),
    );
    expect(Object.keys(componentesMdx).sort()).toEqual([...COMPONENTES_MDX].sort());
    for (const nombre of COMPONENTES_MDX_ESTADISTICA) {
      expect(COMPONENTES_MDX as readonly string[]).not.toContain(nombre);
    }
  });

  it('el plugin admite los de Estadística solo en su contenido', () => {
    for (const ruta of [
      'src/content/estadistica/unidades/1-1.mdx',
      'src/content/estadistica/borradores/1-1.mdx',
      'tests/fixtures/estadistica/unidad-prueba.mdx',
    ]) {
      expect(revisarArbolMdx(conMat, permitidosPara(url(ruta))), ruta).toEqual([]);
    }
    for (const ruta of [
      'src/content/unidades/estructura-de-datos/1-4-pilas.mdx',
      'tests/fixtures/contenido/unidad-completa.mdx',
      'src/content/estadistica-falsa/x.mdx',
    ]) {
      expect(revisarArbolMdx(conMat, permitidosPara(url(ruta)))[0]?.motivo, ruta).toMatch(
        /no está en el registro/,
      );
    }
    expect(permitidosPara(undefined).has('Mat')).toBe(false);
  });
});

describe('compilación real de la unidad de prueba', () => {
  it('compila y se pinta con su mapa, sin estilos en línea', async () => {
    process.chdir(join(raiz, 'tests', 'fixtures', 'r-ejercicios'));
    const modulo = (await import('../fixtures/estadistica/unidad-prueba.mdx')) as {
      default: Parameters<AstroContainer['renderToString']>[0];
    };
    const renderers = await loadRenderers([getContainerRenderer()]);
    const contenedor = await AstroContainer.create({ renderers });
    const html = await contenedor.renderToString(modulo.default, {
      props: { components: componentesMdxEstadistica },
    });
    const todas = etiquetas(html);
    expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
    expect(todas.some((e) => e.nombre === 'math')).toBe(true);
    expect(todas.some((e) => e.nombre === 'svg')).toBe(true);
    expect(todas.some((e) => e.atributos.get('class')?.includes('codigo-r__bloque'))).toBe(true);
    expect(html).not.toContain('Fixture de los tests');
  });
});
