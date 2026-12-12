// Líneas de Busqueda.cpp (2.3) que corresponden a cada nombre de línea del motor
// de búsqueda (LINEAS_BUSQUEDA). Como en lineas-ordenamiento.ts, se calculan en
// el build a partir del archivo real: el bloque vivo escribe bajo el mensaje la
// línea que corre de verdad, con su número y en las dos notaciones.
//
// Cada nombre se busca dentro del método de su algoritmo por el texto exacto del
// código (sin el comentario final). Si el código cambia y un nombre deja de
// aparecer exactamente una vez en su método, el build se detiene.

import { LINEAS_BUSQUEDA, type AlgoritmoBusqueda } from '../engines/busqueda.ts';
import { leerArchivo } from './ejercicios-cpp.ts';
import { codigoSinComentario, type LineaOrdenamiento } from './lineas-ordenamiento.ts';
import { aCorchetes } from './notacion-cpp.ts';

export const RUTA_BUSQUEDA = 'estructura-de-datos/2-3-busqueda/busqueda';
export const ARCHIVO_BUSQUEDA = 'Busqueda.cpp';

const CODIGO: Readonly<Record<AlgoritmoBusqueda, Readonly<Record<string, string>>>> = {
  secuencial: {
    head: 'int Busqueda::secuencial(const int* a, int n, int x) const {',
    cmp: 'if (*(a + i) == x)',
    ret: 'return i;',
    fin: 'return -1;',
  },
  binaria: {
    ini: 'int izq = 0, der = n - 1;',
    // El paso que acierta muestra el return; los demás, la mitad que se descarta.
    ret: 'return med;',
    izq: 'izq = med + 1;',
    der: 'der = med - 1;',
    fin: 'return -1;',
  },
};

/**
 * Las líneas del método del algoritmo para cada nombre que usa su motor. Lanza
 * (y detiene el build) si falta el método, si un nombre del motor no tiene
 * búsqueda o si su código no aparece exactamente una vez en el método.
 * `texto` sirve a los tests para probar un archivo cambiado.
 */
export function lineasDeBusqueda(
  algoritmo: AlgoritmoBusqueda,
  texto: string = leerArchivo(RUTA_BUSQUEDA, ARCHIVO_BUSQUEDA),
): LineaOrdenamiento[] {
  const busquedas = CODIGO[algoritmo];
  const lineas = texto.split('\n');
  const conCorchetes = aCorchetes(texto).split('\n');
  const error = (detalle: string) => new Error(`${ARCHIVO_BUSQUEDA} (${algoritmo}): ${detalle}`);

  const cabecera = `int Busqueda::${algoritmo}(`;
  const inicio = lineas.findIndex((l) => l.startsWith(cabecera));
  if (inicio === -1) throw error('no se encuentra el método.');
  const fin = lineas.findIndex((l, n) => n > inicio && l.trimEnd() === '}');
  if (fin === -1) throw error('el método no se cierra.');
  const delMetodo = lineas
    .slice(inicio, fin)
    .map((l, k) => ({ indice: inicio + k, codigo: codigoSinComentario(l) }));

  const nombres: readonly string[] = LINEAS_BUSQUEDA[algoritmo];
  return nombres.map((nombre) => {
    const codigo = busquedas[nombre];
    if (codigo === undefined) throw error(`el motor usa «${nombre}» y no tiene línea.`);
    const halladas = delMetodo.filter((l) => l.codigo === codigo);
    const elegida = halladas.length === 1 ? halladas[0] : undefined;
    if (elegida === undefined) {
      throw error(
        `«${nombre}» busca «${codigo}» una sola vez y aparece ${String(halladas.length)}.`,
      );
    }
    return {
      nombre,
      numero: elegida.indice + 1,
      punteros: codigoSinComentario(lineas[elegida.indice] ?? ''),
      corchetes: codigoSinComentario(conCorchetes[elegida.indice] ?? ''),
    };
  });
}
