// Cada nombre de línea de los motores de ordenación (LINEAS_BARRAS y
// LINEAS_CUBETAS) apunta a una línea real de Ordenamiento.cpp, dentro del método
// de su algoritmo, con el código que dice el nombre y su vista con corchetes.
// Si el archivo cambia, el build se detiene en vez de señalar otra línea.

import { describe, expect, it } from 'vitest';
import { pasosCubetas, EJEMPLOS_CUBETAS } from '../src/engines/cubetas.ts';
import { pasosBarras, EJEMPLOS_BARRAS } from '../src/engines/ordenacion.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import {
  ALGORITMOS_ORDENACION,
  ARCHIVO_ORDENAMIENTO,
  RUTA_ORDENAMIENTO,
  codigoSinComentario,
  lineasDeOrdenamiento,
  nombresDeLinea,
} from '../src/lib/lineas-ordenamiento.ts';

const texto = leerArchivo(RUTA_ORDENAMIENTO, ARCHIVO_ORDENAMIENTO);
const lineas = texto.split('\n');

/** Primera y última línea (desde 1) del método del algoritmo. */
function metodo(algoritmo: string): [number, number] {
  const inicio = lineas.findIndex((l) => l.startsWith(`void Ordenamiento::${algoritmo}(`));
  const fin = lineas.findIndex((l, n) => n > inicio && l === '}');
  return [inicio + 1, fin + 1];
}

describe('líneas de Ordenamiento.cpp para los motores', () => {
  it.each(ALGORITMOS_ORDENACION)('%s: un nombre del motor, una línea de su método', (alg) => {
    const resultado = lineasDeOrdenamiento(alg);
    const [desde, hasta] = metodo(alg);
    expect(resultado.map((l) => l.nombre)).toEqual([...nombresDeLinea(alg)]);
    for (const l of resultado) {
      expect(l.numero, l.nombre).toBeGreaterThanOrEqual(desde);
      expect(l.numero, l.nombre).toBeLessThanOrEqual(hasta);
      expect(l.punteros, l.nombre).toBe(codigoSinComentario(lineas[l.numero - 1] ?? ''));
      expect(l.punteros).not.toContain('//');
      expect(l.corchetes).not.toContain('*(a +');
    }
    // Cabecera y cierre del método.
    expect(resultado[0]?.numero).toBe(desde);
    expect(resultado.at(-1)?.numero).toBe(hasta);
    expect(resultado.at(-1)?.punteros).toBe('}');
  });

  it('nombres distintos del mismo algoritmo señalan líneas distintas', () => {
    for (const alg of ALGORITMOS_ORDENACION) {
      const numeros = lineasDeOrdenamiento(alg).map((l) => l.numero);
      expect(new Set(numeros).size, alg).toBe(numeros.length);
    }
  });

  it('las líneas clave dicen lo que hacen', () => {
    const de = (alg: (typeof ALGORITMOS_ORDENACION)[number], nombre: string) =>
      lineasDeOrdenamiento(alg).find((l) => l.nombre === nombre);
    expect(de('burbuja', 'cmp')?.punteros).toBe('if (*(a + j) > *(a + j + 1)) {');
    expect(de('burbuja', 'cmp')?.corchetes).toBe('if (a[j] > a[j + 1]) {');
    expect(de('quicksort', 'piv')?.corchetes).toBe('int pivote = a[(izq + der) / 2];');
    expect(de('shellsort', 'shift')?.corchetes).toBe('a[j] = a[j - salto];');
    expect(de('radix', 'deq')?.corchetes).toBe('a[pos] = cubetas[k]->desencolar();');
    // El for de recoger es el 2.º de los tres iguales de distribucion.
    const fors = lineas
      .map((l, n) => ({ n: n + 1, l: l.trim() }))
      .filter((x) => x.l === 'for (int k = 0; k < rango; k++)')
      .map((x) => x.n);
    expect(fors).toHaveLength(3);
    expect(de('distribucion', 'fork')?.numero).toBe(fors[1]);
  });

  it('cada paso de los ejemplos tiene su línea', () => {
    for (const alg of ['intercambio', 'burbuja', 'quicksort', 'shellsort'] as const) {
      const nombres = new Set(lineasDeOrdenamiento(alg).map((l) => l.nombre));
      for (const e of EJEMPLOS_BARRAS[alg]) {
        for (const p of pasosBarras(alg, e.valores)) expect(nombres.has(p.linea)).toBe(true);
      }
    }
    for (const alg of ['distribucion', 'radix'] as const) {
      const nombres = new Set(lineasDeOrdenamiento(alg).map((l) => l.nombre));
      for (const e of EJEMPLOS_CUBETAS[alg]) {
        for (const p of pasosCubetas(alg, e.valores)) expect(nombres.has(p.linea)).toBe(true);
      }
    }
  });

  it('si el código cambia, se detiene en vez de señalar otra línea', () => {
    const cambiado = texto.replace('        cambio = false;', '        cambio = 0;');
    expect(() => lineasDeOrdenamiento('burbuja', cambiado)).toThrow(/reset/);
    const repetido = texto.replace(
      '    int i = izq, j = der;',
      '    int i = izq, j = der;\n    i++;',
    );
    expect(() => lineasDeOrdenamiento('quicksort', repetido)).toThrow(/inc/);
    const sinMetodo = texto.replace('void Ordenamiento::radix(', 'void Ordenamiento::radixX(');
    expect(() => lineasDeOrdenamiento('radix', sinMetodo)).toThrow(/método/);
  });

  it('quita el comentario final sin tocar el código', () => {
    expect(codigoSinComentario('        int aux = *(a + i);   // int aux = a[i];')).toBe(
      'int aux = *(a + i);',
    );
    expect(codigoSinComentario('}')).toBe('}');
  });
});
