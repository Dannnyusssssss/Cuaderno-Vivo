// Barras de ordenación y cubetas pintadas en el build (DESIGN.md §5): las dos
// caras (la viva en el paso 0 del «Ejemplo de clase», con los controles y los
// ejemplos inactivos hasta montar; la estática con el inicio y el final), la
// línea de Ordenamiento.cpp bajo el mensaje y una por cada nombre del motor en
// el <template>, sin estilos en línea (CSP) y con las props en lista blanca.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { etiquetas } from '../scripts/lib/dist.ts';
import BarrasOrdenacion from '../src/components/BarrasOrdenacion.astro';
import Cubetas from '../src/components/Cubetas.astro';
import { COMPONENTES_MDX } from '../src/config/mdx.ts';
import {
  ALGORITMOS_CUBETAS,
  EJEMPLOS_CUBETAS,
  LINEAS_CUBETAS,
  pasosCubetas,
} from '../src/engines/cubetas.ts';
import {
  ALGORITMOS_BARRAS,
  EJEMPLOS_BARRAS,
  LINEAS_BARRAS,
  pasosBarras,
} from '../src/engines/ordenacion.ts';
import { lineasDeOrdenamiento } from '../src/lib/lineas-ordenamiento.ts';

const pintar = async (
  componente: Parameters<AstroContainer['renderToString']>[0],
  props: Record<string, unknown>,
): Promise<string> => {
  const contenedor = await AstroContainer.create();
  return contenedor.renderToString(componente, { props });
};

const caras = (html: string) => ({
  vivo: html.slice(
    html.indexOf('data-orden-cara="vivo"'),
    html.indexOf('data-orden-cara="estatico"'),
  ),
  estatico: html.slice(html.indexOf('data-orden-cara="estatico"')),
});

const contar = (texto: string, patron: RegExp) => texto.match(patron)?.length ?? 0;

/**
 * Los enganches que busca la isla (piezas() de src/islands/ordenacion.ts): uno de
 * cada en la cara viva y ninguno en la estática. Si uno se renombra, la isla
 * quedaría en la versión estática con los tests en verde; aquí no.
 */
const ENGANCHES = [
  'data-rec-cuenta',
  'data-rec-mensaje',
  'data-rec-entrada',
  'data-rec-datos',
  'data-rec-error',
  'data-orden-codigo',
  'data-orden-lineas',
  'data-orden-variables',
  'data-rec-accion="anterior"',
  'data-rec-accion="siguiente"',
  'data-rec-accion="reproducir"',
];
function comprobarEnganches(html: string, propios: readonly string[], ejemplos: number): void {
  const { vivo, estatico } = caras(html);
  for (const enganche of [...ENGANCHES, ...propios]) {
    expect(vivo.split(enganche).length - 1, enganche).toBe(1);
    expect(estatico, enganche).not.toContain(enganche);
  }
  expect(contar(vivo, /data-orden-ejemplo="\d+"/g)).toBe(ejemplos);
  expect(vivo).toMatch(/<template data-orden-lineas/);
}

describe('BarrasOrdenacion', () => {
  it.each(ALGORITMOS_BARRAS)(
    '%s: paso 0 del ejemplo de clase, controles inactivos, línea del código y cara estática',
    async (alg) => {
      const html = await pintar(BarrasOrdenacion, { titulo: `Prueba ${alg}`, algoritmo: alg });
      const todas = etiquetas(html);
      expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
      expect(
        todas
          .filter((e) => e.atributos.has('data-orden-cara'))
          .map((e) => e.atributos.get('data-orden-cara')),
      ).toEqual(['vivo', 'estatico']);
      // Anterior, Siguiente, Reproducir, Usar y una pastilla por ejemplo: todo inactivo.
      const botones = todas.filter((e) => e.nombre === 'button');
      expect(botones).toHaveLength(4 + EJEMPLOS_BARRAS[alg].length);
      comprobarEnganches(
        html,
        alg === 'quicksort' || alg === 'shellsort'
          ? ['data-orden-barras', 'data-orden-rotulo']
          : ['data-orden-barras'],
        EJEMPLOS_BARRAS[alg].length,
      );
      expect(botones.every((b) => b.atributos.get('aria-disabled') === 'true')).toBe(true);
      expect(botones.every((b) => b.atributos.get('tabindex') === '-1')).toBe(true);

      const ejemplo = EJEMPLOS_BARRAS[alg][0]?.valores ?? [];
      const pasos = pasosBarras(alg, ejemplo);
      const { vivo, estatico } = caras(html);
      expect(vivo).toContain(`Paso 0 de ${String(pasos.length - 1)}`);
      expect(vivo).toContain('hasta 10 números de 0 a 99');
      expect(vivo).toContain(`value="${ejemplo.join(' ')}"`);
      expect(contar(vivo, /class="orden__barra"/g)).toBe(ejemplo.length);
      // La línea del paso 0 (la cabecera del método) y una plantilla por nombre del motor.
      const lineas = lineasDeOrdenamiento(alg);
      expect(vivo).toContain(`Ordenamiento.cpp · línea ${String(lineas[0]?.numero)}`);
      expect(contar(vivo, /<p data-linea="/g)).toBe(LINEAS_BARRAS[alg].length);
      expect(vivo.includes('data-orden-rotulo')).toBe(alg === 'quicksort' || alg === 'shellsort');
      // Estática: inicio y final (todas ya en su sitio) con el mensaje final.
      expect(estatico).toContain(`Al terminar: ${String(pasos.length - 1)} pasos`);
      expect(estatico).toContain('¡Ordenado!');
      expect(contar(estatico, /data-estado="fijo"/g)).toBe(ejemplo.length);
      expect(estatico).not.toContain('data-orden-barras');
      // Altos solo de la escala de 51 escalones.
      for (const e of todas.filter((x) => x.atributos.has('data-alto'))) {
        const alto = Number(e.atributos.get('data-alto'));
        expect(Number.isInteger(alto) && alto >= 0 && alto <= 50).toBe(true);
      }
    },
  );

  it('quicksort trae la línea del pivote solo cuando hay pivote (no en el paso 0)', async () => {
    const html = await pintar(BarrasOrdenacion, { titulo: 'q', algoritmo: 'quicksort' });
    expect(caras(html).vivo).not.toContain('orden__linea');
  });

  it.each([
    { titulo: 'x', algoritmo: 'radix' },
    { titulo: 'x', algoritmo: 'Burbuja' },
    { titulo: 'x' },
    { titulo: '', algoritmo: 'burbuja' },
    { titulo: '¡¡¡!!!', algoritmo: 'burbuja' },
    { titulo: 'x', algoritmo: 'burbuja', otra: 1 },
    { titulo: 'x', algoritmo: 'burbuja', esencial: 'si' },
  ])('rechaza props fuera de la lista blanca (%o)', async (props) => {
    await expect(pintar(BarrasOrdenacion, props)).rejects.toThrow();
  });
});

describe('Cubetas', () => {
  it.each(ALGORITMOS_CUBETAS)(
    '%s: tira y diez cubetas en el paso 0, tope escrito y cara estática',
    async (alg) => {
      const html = await pintar(Cubetas, { titulo: `Prueba ${alg}`, algoritmo: alg });
      const todas = etiquetas(html);
      expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
      const botones = todas.filter((e) => e.nombre === 'button');
      expect(botones).toHaveLength(4 + EJEMPLOS_CUBETAS[alg].length);
      comprobarEnganches(
        html,
        ['data-orden-tira', 'data-orden-cubetas'],
        EJEMPLOS_CUBETAS[alg].length,
      );
      expect(botones.every((b) => b.atributos.get('aria-disabled') === 'true')).toBe(true);

      const ejemplo = EJEMPLOS_CUBETAS[alg][0]?.valores ?? [];
      const pasos = pasosCubetas(alg, ejemplo);
      const { vivo, estatico } = caras(html);
      expect(vivo).toContain(`Paso 0 de ${String(pasos.length - 1)}`);
      expect(vivo).toContain(
        alg === 'radix' ? 'hasta 10 números de 0 a 999' : 'hasta 12 números de 0 a 9',
      );
      expect(contar(vivo, /class="orden__celda"/g)).toBe(ejemplo.length);
      expect(contar(vivo, /class="orden__cubeta"/g)).toBe(10);
      expect(contar(vivo, />vacía</g)).toBe(10);
      expect(contar(vivo, /<p data-linea="/g)).toBe(LINEAS_CUBETAS[alg].length);
      expect(vivo.includes('dígito subrayado')).toBe(alg === 'radix');
      // Estática: solo la tira, al empezar y al terminar (ordenada).
      expect(contar(estatico, /class="orden__cubeta"/g)).toBe(0);
      expect(estatico).toContain(`Al terminar: ${String(pasos.length - 1)} pasos`);
      const ordenado = [...ejemplo].sort((a, b) => a - b);
      const valores = [...estatico.matchAll(/class="orden__celda-valor"[^>]*>([^<]*)</g)].map((m) =>
        Number((m[1] ?? '').trim()),
      );
      expect(valores.slice(ejemplo.length)).toEqual(ordenado);
    },
  );

  it.each([
    { titulo: 'x', algoritmo: 'burbuja' },
    { titulo: 'x' },
    { titulo: 'x', algoritmo: 'radix', otra: 1 },
    { titulo: '   ', algoritmo: 'radix' },
  ])('rechaza props fuera de la lista blanca (%o)', async (props) => {
    await expect(pintar(Cubetas, props)).rejects.toThrow();
  });
});

describe('registro', () => {
  it('al imprimir se ve la cara estática, no la viva', () => {
    const hoja = readFileSync('src/styles/ordenacion.css', 'utf8');
    const impresion = hoja.slice(hoja.indexOf('@media print'));
    expect(impresion).toMatch(/\.orden \.orden__vivo \{\s*display: none !important;/);
    expect(impresion).toMatch(/\.orden \.orden__estatico \{\s*display: grid !important;/);
  });

  it('las dos están en el MDX cerrado', () => {
    expect(COMPONENTES_MDX).toContain('BarrasOrdenacion');
    expect(COMPONENTES_MDX).toContain('Cubetas');
  });
});
