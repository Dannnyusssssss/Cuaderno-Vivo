// Los números de la teoría de Estadística salen de R. Cada decimal escrito con
// coma en una unidad (texto, tablas, fórmulas, quiz, tarjetas) tiene que estar en
// la salida, el script o el enunciado de algún ejercicio de esa unidad, exacto,
// redondeado a los decimales que se muestran o, si lleva «%», como porcentaje. Un
// resultado negativo tiene que ser negativo también en R. Esas salidas las
// comprueba check:r. Los datos de los gráficos se comparan con sus CSV.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listarEjerciciosR } from '../../src/lib/estadistica/ejercicios-r.ts';

const RAIZ = join(import.meta.dirname, '..', '..');
const UNIDADES = join(RAIZ, 'src', 'content', 'estadistica', 'unidades');
const archivos = readdirSync(UNIDADES).filter((n) => n.endsWith('.mdx'));

const leer = (...partes: string[]) => readFileSync(join(...partes), 'utf8');

/** Números de R (con punto) y de los enunciados (con coma) de una unidad. */
function numerosDeR(unidad: string): number[] {
  const numeros: number[] = [];
  for (const ruta of listarEjerciciosR(RAIZ).filter((r) =>
    r.startsWith(`estadistica/${unidad}/`),
  )) {
    const dir = join(RAIZ, 'r', ruta);
    const deR = `${leer(dir, 'script.R')}\n${leer(dir, 'salida.txt')}`;
    numeros.push(...[...deR.matchAll(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g)].map((m) => Number(m[0])));
    const enunciado = (JSON.parse(leer(dir, 'meta.json')) as { enunciado: string }).enunciado;
    numeros.push(
      ...[...enunciado.matchAll(/\d+(?:,\d+)?/g)].map((m) => Number(m[0].replace(',', '.'))),
    );
  }
  return numeros;
}

/** ¿El número publicado («−0,75», «47,50 %») es alguno de los de R, redondeado? */
function sale(texto: string, deR: readonly number[]): boolean {
  const cifras = texto.replace(' %', '');
  const decimales = cifras.split(',')[1]?.length ?? 0;
  const valor = Number(cifras.replace('−', '-').replace(',', '.'));
  const margen = 0.5 * 10 ** -decimales + 1e-9;
  // Sin signo en el texto basta la magnitud: «baja 0,5» puede ser −0.5 en R.
  const igual = (r: number) => Math.abs((valor < 0 ? r : Math.abs(r)) - valor) <= margen;
  return deR.some((r) => igual(r) || (texto.endsWith('%') && igual(r * 100)));
}

/**
 * El texto publicado, sin las opciones del quiz: las incorrectas llevan números
 * falsos a propósito, y el valor de la correcta lo repite su explicación. Tampoco
 * cuenta el nombre de la regla 68-95-99,7.
 */
const textoPublicado = (mdx: string): string =>
  mdx.replace(/^ {4}opciones:[^]*?(?=^ {4}correcta:)/gm, '').replaceAll('68-95-99,7', '');

/** Una columna numérica de un CSV de los ejercicios. */
function columna(ruta: string, nombre: string): number[] {
  const [cabeza = '', ...filas] = leer(RAIZ, 'r', 'estadistica', ruta).trim().split(/\r?\n/);
  const i = cabeza.split(',').indexOf(nombre);
  return filas.map((f) => Number(f.split(',')[i]));
}

/** Las listas de números de un atributo («datos», «x», «y») en los bloques dados. */
const listas = (mdx: string, atributo: string): number[][] =>
  [...mdx.matchAll(new RegExp(`\\b${atributo}=\\{\\[([^\\]]*)\\]\\}`, 'g'))].map((m) =>
    (m[1] ?? '')
      .split(',')
      .filter((t) => t.trim() !== '')
      .map(Number),
  );

describe('números publicados', () => {
  it('hay unidades que revisar', () => {
    expect(archivos.length).toBeGreaterThan(0);
  });

  it.each(archivos)('%s: todos los decimales salen de R', (archivo) => {
    const deR = numerosDeR(archivo.replace('.mdx', ''));
    const texto = textoPublicado(leer(UNIDADES, archivo));
    const publicados = [
      ...texto.matchAll(/(?<![\d,])(?:(?<=\s)−)?\d+,\d+(?![\d,]*\d)(?: %)?/g),
    ].map((m) => m[0]);
    expect(publicados.length).toBeGreaterThan(20);
    expect([...new Set(publicados)].filter((n) => !sale(n, deR))).toEqual([]);
  });

  it('un número inventado se detecta', () => {
    const deR = numerosDeR('1-2');
    expect(sale('0,3522', deR)).toBe(true);
    expect(sale('0,3523', deR)).toBe(false);
    expect(sale('−1,25', deR)).toBe(true);
    expect(sale('−0,3522', deR)).toBe(false);
    expect(sale('35,22 %', deR)).toBe(true);
    expect(sale('35,22', deR)).toBe(false);
  });

  it('los gráficos de la 1.1 usan los datos de los ejercicios', () => {
    const mdx = leer(UNIDADES, '1-1.mdx');
    const minutos = columna('1-1/atipicos/tiempos-atencion.csv', 'minutos');
    const q1 = /x <- c\(([^)]*)\)/.exec(leer(RAIZ, 'r/estadistica/1-1/tres-q1/script.R'))?.[1];
    const espera = (q1 ?? '').split(',').map(Number);
    const conjuntos = listas(mdx, 'datos');
    expect(conjuntos.length).toBeGreaterThanOrEqual(3);
    for (const datos of conjuntos) expect([minutos, espera]).toContainEqual(datos);
    const transporte = '1-1/dos-variables/transporte.csv';
    expect(listas(mdx, 'x')).toEqual([columna(transporte, 'distancia_km')]);
    expect(listas(mdx, 'y')).toEqual([columna(transporte, 'trayecto_min')]);
  });
});
