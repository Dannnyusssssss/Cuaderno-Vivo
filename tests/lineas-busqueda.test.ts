// Cada nombre de línea del motor de búsqueda (LINEAS_BUSQUEDA) apunta a una
// línea real de Busqueda.cpp, dentro del método de su algoritmo, con el código
// que dice el nombre. Si el archivo cambia, el build se detiene en vez de
// señalar otra línea.

import { describe, expect, it } from 'vitest';
import {
  ALGORITMOS_BUSQUEDA,
  EJEMPLOS_BUSQUEDA,
  LINEAS_BUSQUEDA,
  pasosBusqueda,
} from '../src/engines/busqueda.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { ARCHIVO_BUSQUEDA, RUTA_BUSQUEDA, lineasDeBusqueda } from '../src/lib/lineas-busqueda.ts';
import { codigoSinComentario } from '../src/lib/lineas-ordenamiento.ts';

const texto = leerArchivo(RUTA_BUSQUEDA, ARCHIVO_BUSQUEDA);
const lineas = texto.split('\n');

/** Primera y última línea (desde 1) del método del algoritmo. */
function metodo(alg: string): [number, number] {
  const inicio = lineas.findIndex((l) => l.startsWith(`int Busqueda::${alg}(`));
  const fin = lineas.findIndex((l, n) => n > inicio && l === '}');
  if (inicio === -1 || fin === -1) throw new Error(`Sin método ${alg}`);
  return [inicio + 1, fin + 1];
}

describe('líneas de Busqueda.cpp para el motor de búsqueda', () => {
  it.each(ALGORITMOS_BUSQUEDA)('%s: un nombre del motor, una línea de su método', (alg) => {
    const resultado = lineasDeBusqueda(alg);
    expect(resultado.map((l) => l.nombre)).toEqual([...LINEAS_BUSQUEDA[alg]]);
    const [desde, hasta] = metodo(alg);
    for (const l of resultado) {
      expect(l.numero, l.nombre).toBeGreaterThanOrEqual(desde);
      expect(l.numero, l.nombre).toBeLessThanOrEqual(hasta);
      expect(l.punteros, l.nombre).toBe(codigoSinComentario(lineas[l.numero - 1] ?? ''));
      expect(l.punteros).not.toContain('//');
    }
    const numeros = resultado.map((l) => l.numero);
    expect(new Set(numeros).size).toBe(numeros.length);
  });

  it('las líneas dicen lo que hacen, en las dos notaciones', () => {
    const de = (alg: 'secuencial' | 'binaria', nombre: string) =>
      lineasDeBusqueda(alg).find((l) => l.nombre === nombre);
    expect(de('secuencial', 'head')?.numero).toBe(metodo('secuencial')[0]);
    expect(de('secuencial', 'cmp')).toMatchObject({
      punteros: 'if (*(a + i) == x)',
      corchetes: 'if (a[i] == x)',
    });
    expect(de('secuencial', 'ret')?.punteros).toBe('return i;');
    // El return -1 de la secuencial va fuera y después del for.
    expect(de('secuencial', 'fin')?.numero).toBe(metodo('secuencial')[1] - 1);
    expect(de('binaria', 'ini')?.punteros).toBe('int izq = 0, der = n - 1;');
    expect(de('binaria', 'ret')?.punteros).toBe('return med;');
    // La comparación que decide la mitad está justo encima de izq = med + 1.
    const izq = de('binaria', 'izq');
    expect(izq?.punteros).toBe('izq = med + 1;');
    expect(codigoSinComentario(lineas[(izq?.numero ?? 0) - 2] ?? '')).toBe('if (*(a + med) < x)');
    expect(de('binaria', 'der')?.punteros).toBe('der = med - 1;');
    expect(de('binaria', 'fin')?.numero).toBe(metodo('binaria')[1] - 1);
  });

  it('cada paso de los ejemplos y de los bordes tiene su línea', () => {
    for (const alg of ALGORITMOS_BUSQUEDA) {
      const nombres = new Set(lineasDeBusqueda(alg).map((l) => l.nombre));
      const { valores, buscado } = EJEMPLOS_BUSQUEDA[alg];
      const casos: [readonly number[], number][] = [
        [valores, buscado],
        [valores, 1000 - 1],
        [[5], 5],
        [[5], -5],
      ];
      for (const [v, x] of casos) {
        for (const p of pasosBusqueda(alg, v, x)) expect(nombres.has(p.linea)).toBe(true);
      }
    }
  });

  it('si el código cambia, se detiene en vez de señalar otra línea', () => {
    const cambiado = texto.replace('            izq = med + 1;', '            izq = 1 + med;');
    expect(cambiado).not.toBe(texto);
    expect(() => lineasDeBusqueda('binaria', cambiado)).toThrow(/«izq»/);
    const repetido = texto.replace('            return i;', '            return i;\n    return i;');
    expect(() => lineasDeBusqueda('secuencial', repetido)).toThrow(/«ret».*aparece 2/);
    const sinMetodo = texto.replace('int Busqueda::binaria(', 'int Busqueda::binaria2(');
    expect(() => lineasDeBusqueda('binaria', sinMetodo)).toThrow(/método/);
    // binariaRec tiene su propio return med; y return -1;: no cuentan para binaria.
    expect(texto.match(/return med;/g)).toHaveLength(2);
    expect(() => lineasDeBusqueda('binaria')).not.toThrow();
  });
});
