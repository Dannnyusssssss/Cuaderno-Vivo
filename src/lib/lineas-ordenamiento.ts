// Líneas de Ordenamiento.cpp (2.1) que corresponden a cada nombre de línea de
// los motores de ordenación (LINEAS_BARRAS y LINEAS_CUBETAS). Se calculan en el
// build a partir del archivo real, así el bloque vivo escribe bajo el mensaje
// la línea que corre de verdad, con su número y en las dos notaciones.
//
// Cada nombre se busca dentro del método de su algoritmo por el texto exacto
// del código (sin el comentario final). Si el código cambia y un nombre deja de
// aparecer exactamente una vez (o en la vez pedida), el build se detiene.

import { ALGORITMOS_CUBETAS, LINEAS_CUBETAS, type AlgoritmoCubetas } from '../engines/cubetas.ts';
import { ALGORITMOS_BARRAS, LINEAS_BARRAS, type AlgoritmoBarras } from '../engines/ordenacion.ts';
import { leerArchivo } from './ejercicios-cpp.ts';
import { aCorchetes } from './notacion-cpp.ts';
import { tokenizar } from './tokenizador-cpp.ts';

export type AlgoritmoOrdenacion = AlgoritmoBarras | AlgoritmoCubetas;

export const RUTA_ORDENAMIENTO = 'estructura-de-datos/2-1-ordenacion-interna/ordenamiento';
export const ARCHIVO_ORDENAMIENTO = 'Ordenamiento.cpp';

/** Texto exacto del código de la línea; con número, la vez en que aparece (desde 1). */
type Busqueda = string | readonly [string, number];

/** La línea de cierre del método («}» en la columna 0). */
const CIERRE = Symbol('cierre');

const CODIGO: Readonly<
  Record<AlgoritmoOrdenacion, Readonly<Record<string, Busqueda | typeof CIERRE>>>
> = {
  intercambio: {
    head: 'void Ordenamiento::intercambio(int* a, int n) {',
    fori: 'for (int i = 0; i < n - 1; i++)',
    cmp: 'if (*(a + i) > *(a + j)) {',
    s1: 'int aux = *(a + i);',
    s2: '*(a + i) = *(a + j);',
    s3: '*(a + j) = aux;',
    end: CIERRE,
  },
  burbuja: {
    head: 'void Ordenamiento::burbuja(int* a, int n) {',
    init: 'bool cambio = true;',
    forp: 'for (int p = 0; p < n - 1 && cambio; p++) {',
    reset: 'cambio = false;',
    cmp: 'if (*(a + j) > *(a + j + 1)) {',
    s1: 'int aux = *(a + j);',
    s2: '*(a + j) = *(a + j + 1);',
    s3: '*(a + j + 1) = aux;',
    flag: 'cambio = true;',
    end: CIERRE,
  },
  quicksort: {
    head: 'void Ordenamiento::quicksort(int* a, int izq, int der) {',
    ij: 'int i = izq, j = der;',
    piv: 'int pivote = *(a + (izq + der) / 2);',
    wi: 'while (*(a + i) < pivote) i++;',
    wj: 'while (*(a + j) > pivote) j--;',
    ifij: 'if (i <= j) {',
    s1: 'int aux = *(a + i);',
    s2: '*(a + i) = *(a + j);',
    s3: '*(a + j) = aux;',
    inc: 'i++;',
    dec: 'j--;',
    wend: '} while (i <= j);',
    recL: 'if (izq < j) quicksort(a, izq, j);',
    recR: 'if (i < der) quicksort(a, i, der);',
    end: CIERRE,
  },
  shellsort: {
    head: 'void Ordenamiento::shellsort(int* a, int n) {',
    fors: 'for (int salto = n / 2; salto > 0; salto /= 2)',
    fori: 'for (int i = salto; i < n; i++) {',
    temp: 'int temp = *(a + i);',
    jini: 'int j = i;',
    wh: 'while (j >= salto && *(a + j - salto) > temp) {',
    shift: '*(a + j) = *(a + j - salto);',
    jdec: 'j -= salto;',
    put: '*(a + j) = temp;',
    end: CIERRE,
  },
  distribucion: {
    head: 'void Ordenamiento::distribucion(int* a, int n, int rango) {',
    new: 'Cola** cubetas = new Cola*[rango];',
    mk: '*(cubetas + k) = new Cola();',
    v: 'int v = *(a + i);',
    enc: '(*(cubetas + v))->encolar(v);',
    pos: 'int pos = 0;',
    // El mismo for aparece tres veces (crear, recoger y liberar): el de recoger es el 2.º.
    fork: ['for (int k = 0; k < rango; k++)', 2],
    wh: 'while (!(*(cubetas + k))->estaVacia()) {',
    deq: '*(a + pos) = (*(cubetas + k))->desencolar();',
    posinc: 'pos++;',
    free2: 'delete *(cubetas + k);',
    end: CIERRE,
  },
  radix: {
    head: 'void Ordenamiento::radix(int* a, int n) {',
    mayor: 'int mayor = *a;',
    mk: '*(cubetas + k) = new Cola();',
    exp: 'for (int exp = 1; mayor / exp > 0; exp *= 10) {',
    d: 'int d = (*(a + i) / exp) % 10;',
    enc: '(*(cubetas + d))->encolar(*(a + i));',
    pos: 'int pos = 0;',
    wh: 'while (!(*(cubetas + k))->estaVacia()) {',
    deq: '*(a + pos) = (*(cubetas + k))->desencolar();',
    posinc: 'pos++;',
    free2: 'delete *(cubetas + k);',
    end: CIERRE,
  },
};

/** Una línea del archivo lista para escribirse bajo el mensaje. */
export interface LineaOrdenamiento {
  /** Nombre de la línea en el motor («cmp», «deq»…). */
  readonly nombre: string;
  /** Número de línea en Ordenamiento.cpp (desde 1). */
  readonly numero: number;
  /** El código con *(a + i), sin sangría ni comentario. */
  readonly punteros: string;
  /** El mismo código en la vista con corchetes. */
  readonly corchetes: string;
}

/** El código de una línea sin su comentario final y sin espacios a los lados. */
export function codigoSinComentario(linea: string): string {
  return tokenizar(linea)
    .filter((t) => t.tipo !== 'comentario')
    .map((t) => t.texto)
    .join('')
    .trim();
}

/** Nombres de línea que usa el motor de ese algoritmo. */
export function nombresDeLinea(algoritmo: AlgoritmoOrdenacion): readonly string[] {
  return (ALGORITMOS_BARRAS as readonly string[]).includes(algoritmo)
    ? LINEAS_BARRAS[algoritmo as AlgoritmoBarras]
    : LINEAS_CUBETAS[algoritmo as AlgoritmoCubetas];
}

export const ALGORITMOS_ORDENACION: readonly AlgoritmoOrdenacion[] = [
  ...ALGORITMOS_BARRAS,
  ...ALGORITMOS_CUBETAS,
];

/**
 * Las líneas del método del algoritmo para cada nombre que usa su motor. Lanza
 * (y detiene el build) si falta el método, si un nombre del motor no tiene
 * búsqueda o si su código no aparece exactamente donde se espera.
 * `texto` sirve a los tests para probar un archivo cambiado.
 */
export function lineasDeOrdenamiento(
  algoritmo: AlgoritmoOrdenacion,
  texto: string = leerArchivo(RUTA_ORDENAMIENTO, ARCHIVO_ORDENAMIENTO),
): LineaOrdenamiento[] {
  const busquedas = CODIGO[algoritmo];
  const lineas = texto.split('\n');
  const conCorchetes = aCorchetes(texto).split('\n');
  const error = (detalle: string) =>
    new Error(`${ARCHIVO_ORDENAMIENTO} (${algoritmo}): ${detalle}`);

  const cabecera = `void Ordenamiento::${algoritmo}(`;
  const inicio = lineas.findIndex((l) => l.startsWith(cabecera));
  if (inicio === -1) throw error('no se encuentra el método.');
  const fin = lineas.findIndex((l, n) => n > inicio && l.trimEnd() === '}');
  if (fin === -1) throw error('el método no se cierra.');
  const delMetodo = lineas
    .slice(inicio, fin)
    .map((l, k) => ({ indice: inicio + k, codigo: codigoSinComentario(l) }));

  return nombresDeLinea(algoritmo).map((nombre) => {
    const busqueda = busquedas[nombre];
    if (busqueda === undefined) throw error(`el motor usa «${nombre}» y no tiene línea.`);
    let indice: number;
    if (busqueda === CIERRE) {
      indice = fin;
    } else {
      const [codigo, vez] = typeof busqueda === 'string' ? [busqueda, null] : busqueda;
      const halladas = delMetodo.filter((l) => l.codigo === codigo);
      const elegida =
        vez === null ? (halladas.length === 1 ? halladas[0] : undefined) : halladas[vez - 1];
      if (elegida === undefined) {
        throw error(
          `«${nombre}» busca «${codigo}» ${vez === null ? 'una sola vez' : `por ${String(vez)}.ª vez`} y aparece ${String(halladas.length)}.`,
        );
      }
      indice = elegida.indice;
    }
    return {
      nombre,
      numero: indice + 1,
      punteros: codigoSinComentario(lineas[indice] ?? ''),
      corchetes: codigoSinComentario(conCorchetes[indice] ?? ''),
    };
  });
}
