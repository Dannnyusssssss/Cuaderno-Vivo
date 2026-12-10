// Tabla «Los seis con la misma entrada» de la Unidad 2.1 (2.1.6): es estática en
// el MDX, así que sus cifras se recalculan aquí con los motores. Si cambia un
// motor o alguien toca un número a mano, este test falla. Las complejidades y la
// memoria son teoría: las revisa el revisor de contenido. La estabilidad no se ve
// con enteros solos (los motores no distinguen dos iguales): se fija aquí con los
// contraejemplos que da la teoría de cada subtema.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EJEMPLOS_CUBETAS, pasosCubetas, type PasoCubetas } from '../src/engines/cubetas.ts';
import { pasosBarras, type PasoBarras } from '../src/engines/ordenacion.ts';

// La unidad todavía no se publica: el borrador vive en src/dev/ hasta B3. Al
// publicarla, esta ruta pasa a src/content/unidades/estructura-de-datos/.
const ARCHIVO = 'src/dev/unidad-2-1.mdx';
const MDX = readFileSync(ARCHIVO, 'utf8');
/** El texto con cada grupo de espacios y saltos como un espacio: reajustar líneas no rompe nada. */
const PLANO = MDX.replace(/\s+/g, ' ');

/** Estable o no, en el orden de la tabla (los contraejemplos están en la teoría). */
const ESTABLE = ['No', 'Sí', 'No', 'No', 'Sí', 'Sí'];

const METODOS = [
  ['Intercambio', (e: number[]) => pasosBarras('intercambio', e)],
  ['Burbuja', (e: number[]) => pasosBarras('burbuja', e)],
  ['Quicksort', (e: number[]) => pasosBarras('quicksort', e)],
  ['Shellsort', (e: number[]) => pasosBarras('shellsort', e)],
  ['Distribución', (e: number[]) => pasosCubetas('distribucion', e)],
  ['Radix', (e: number[]) => pasosCubetas('radix', e)],
] as const satisfies readonly (readonly [string, (e: number[]) => (PasoBarras | PasoCubetas)[]])[];

/** El bloque de la tabla: desde su `<Figura>` hasta el cierre. */
function figura(): string {
  const inicio = MDX.indexOf('<Figura pie="Los seis con ');
  expect(inicio, 'falta la figura de la comparación').toBeGreaterThan(-1);
  const fin = MDX.indexOf('</Figura>', inicio);
  expect(fin).toBeGreaterThan(inicio);
  return MDX.slice(inicio, fin);
}

/** La entrada escrita en el pie: «Los seis con 7 3 9 … (n = 10)». */
function entrada(): number[] {
  const m = /<Figura pie="Los seis con ((?:\d+ )+\d+) \(n = (\d+)\)/.exec(figura());
  expect(m, 'el pie no dice la entrada ni n').not.toBeNull();
  const valores = (m?.[1] ?? '').split(' ').map(Number);
  expect(valores).toHaveLength(Number(m?.[2]));
  return valores;
}

/** Filas de la tabla: celdas sin los bordes ni el relleno. */
function filas(): string[][] {
  return figura()
    .split('\n')
    .filter((l) => l.startsWith('| '))
    .map((l) =>
      l
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim()),
    );
}

const contar = (pasos: readonly { linea: string }[], linea: string) =>
  pasos.filter((p) => p.linea === linea).length;

describe('comparación de los seis métodos (2.1.6)', () => {
  it('la entrada es el «Ejemplo de clase» de la distribución y vale para los seis', () => {
    const ejemplo = EJEMPLOS_CUBETAS.distribucion.find((e) => e.nombre === 'Ejemplo de clase');
    expect(entrada()).toEqual(ejemplo?.valores);
    expect(PLANO).toContain(`el mismo arreglo, ${entrada().join(' ')}, el «Ejemplo de clase»`);
    // Ningún motor la rechaza (cada uno valida con sus topes).
    for (const [, correr] of METODOS) expect(() => correr(entrada())).not.toThrow();
  });

  it('la tabla tiene los seis, en orden, con las columnas de la teoría', () => {
    const [cabecera, separador, ...cuerpo] = filas();
    expect(cabecera).toEqual([
      'Método',
      'Pasos',
      'Tiempo (mejor · peor)',
      'Estable',
      'Memoria extra',
    ]);
    expect(separador?.every((c) => /^-+$/.test(c))).toBe(true);
    expect(cuerpo.map((f) => f[0])).toEqual(METODOS.map(([nombre]) => nombre));
    for (const fila of cuerpo) {
      expect(fila).toHaveLength(5);
    }
    expect(cuerpo.map((f) => f[3])).toEqual(ESTABLE);
    // Cada «No» lleva su contraejemplo en la teoría.
    for (const ejemplo of ['queda 1 2′ 2', 'termina detrás del 3′: 1 3′ 3', 'queda 1′ 1 2 3']) {
      expect(PLANO).toContain(ejemplo);
    }
  });

  it('los pasos de cada fila son los del motor con esa entrada', () => {
    const cuerpo = filas().slice(2);
    for (const [i, [nombre, correr]] of METODOS.entries()) {
      expect(cuerpo[i]?.[1], nombre).toBe(String(correr(entrada()).length));
    }
  });

  it('los seis terminan en el arreglo ordenado que dice el texto', () => {
    const ordenado = [...entrada()].sort((a, b) => a - b);
    for (const [nombre, correr] of METODOS) {
      expect(correr(entrada()).at(-1)?.arreglo, nombre).toEqual(ordenado);
    }
    expect(PLANO).toContain(`Los seis terminan en ${ordenado.join(' ')}.`);
  });

  it('las cifras de «Cómo leerla» salen de los mismos pasos', () => {
    const e = entrada();
    const [inter, burb, quick, shell, dist, radix] = METODOS.map(([, correr]) => correr(e));
    if (!inter || !burb || !quick || !shell || !dist || !radix) throw new Error('faltan métodos');
    expect(e.every((v) => v >= 0 && v <= 9)).toBe(true);
    expect(PLANO).toContain('diez números de 0 a 9');
    for (const [p, linea] of [
      [inter, 'cmp'],
      [burb, 'cmp'],
      [inter, 's1'],
      [burb, 's1'],
      [radix, 'd'],
    ] as const) {
      expect(contar(p, linea), `sin pasos «${linea}»`).toBeGreaterThan(0);
    }
    // Los que reparten frente a los que comparan.
    const comparan = [inter, burb, quick, shell].map((p) => p.length);
    expect(PLANO).toContain(
      `(${String(dist.length)} y ${String(radix.length)} contra ${String(Math.min(...comparan))} a ${String(Math.max(...comparan))})`,
    );
    expect(Math.max(dist.length, radix.length) * 2).toBeLessThan(Math.min(...comparan));
    // Comparaciones (línea del if) e intercambios (primera línea del intercambio).
    expect(PLANO).toContain(
      `(${String(contar(inter, 'cmp'))} y ${String(contar(burb, 'cmp'))} veces)`,
    );
    expect(PLANO).toContain(
      `intercambia más (${String(contar(burb, 's1'))} contra ${String(contar(inter, 's1'))})`,
    );
    expect(contar(burb, 's1')).toBeGreaterThan(contar(inter, 's1'));
    // Con un solo dígito, radix reparte una sola vez: un dígito por número.
    expect(contar(radix, 'd')).toBe(e.length);
    expect(PLANO).toContain('hace una sola pasada, con exp = 1');
    // «Con 10 números, quicksort da más pasos que intercambio.»
    expect(quick.length).toBeGreaterThan(inter.length);
    expect(PLANO).toContain('con 10 números, quicksort da más pasos que intercambio');
    expect(e).toHaveLength(10);
  });
});
