// Líneas de Mezcla.cpp (2.2) que corresponden a cada nombre de línea del motor
// de mezcla (LINEAS_MEZCLA). Como en lineas-ordenamiento.ts, se calculan en el
// build a partir del archivo real: el bloque vivo escribe bajo el mensaje la
// línea que corre de verdad, con su número y en las dos notaciones.
//
// Un paso de la mezcla recorre varios métodos (la pasada, el reparto y la
// mezcla), así que cada nombre dice en qué método se busca y el texto exacto del
// código (sin el comentario final). Si el código cambia y un nombre deja de
// aparecer exactamente una vez (o en la vez pedida) en su método, el build se
// detiene.

import { LINEAS_MEZCLA, type AlgoritmoMezcla } from '../engines/mezcla.ts';
import { leerArchivo } from './ejercicios-cpp.ts';
import { codigoSinComentario, type LineaOrdenamiento } from './lineas-ordenamiento.ts';
import { aCorchetes } from './notacion-cpp.ts';

export const RUTA_MEZCLA = 'estructura-de-datos/2-2-ordenacion-externa/mezcla';
export const ARCHIVO_MEZCLA = 'Mezcla.cpp';

/** Dónde está la línea: el método (su cabecera, hasta el «(») y el código; con número, la vez. */
interface Busqueda {
  readonly metodo: string;
  readonly codigo: string;
  readonly vez?: number;
}

const CODIGO: Readonly<Record<AlgoritmoMezcla, Readonly<Record<string, Busqueda>>>> = {
  directa: {
    head: { metodo: 'int Mezcla::directa', codigo: 'int Mezcla::directa(int n) {' },
    t: { metodo: 'int Mezcla::directa', codigo: 'for (int t = 1; t < n; t *= 2) {' },
    // El reparto señala la lectura de F: cada vuelta del while lee un valor y lo escribe en F1 o F2.
    rep: { metodo: 'void Mezcla::repartirDirecta', codigo: 'while (f >> x) {' },
    par: { metodo: 'void Mezcla::mezclarDirecta', codigo: 'while (hayA || hayB) {' },
    // F escribe el de F1 / el de F2: la 1.ª vez es la de la comparación, la 2.ª la del resto.
    f1: { metodo: 'void Mezcla::mezclarDirecta', codigo: 'f << a << " ";', vez: 1 },
    f2: { metodo: 'void Mezcla::mezclarDirecta', codigo: 'f << b << " ";', vez: 1 },
    r1: { metodo: 'void Mezcla::mezclarDirecta', codigo: 'f << a << " ";', vez: 2 },
    r2: { metodo: 'void Mezcla::mezclarDirecta', codigo: 'f << b << " ";', vez: 2 },
    // t *= 2 corre en la cabecera del for: la misma línea que la condición («t»).
    dup: { metodo: 'int Mezcla::directa', codigo: 'for (int t = 1; t < n; t *= 2) {' },
    end: { metodo: 'int Mezcla::directa', codigo: 'return pasadas;' },
  },
  natural: {
    head: { metodo: 'int Mezcla::natural', codigo: 'int Mezcla::natural() {' },
    do: { metodo: 'int Mezcla::natural', codigo: 'do {' },
    rep: { metodo: 'void Mezcla::repartirNatural', codigo: 'while (f >> x) {' },
    par: { metodo: 'int Mezcla::mezclarNatural', codigo: 'tramos++;' },
    f1: { metodo: 'int Mezcla::mezclarNatural', codigo: 'f << a << " ";', vez: 1 },
    f2: { metodo: 'int Mezcla::mezclarNatural', codigo: 'f << b << " ";', vez: 1 },
    r1: { metodo: 'int Mezcla::mezclarNatural', codigo: 'f << a << " ";', vez: 2 },
    r2: { metodo: 'int Mezcla::mezclarNatural', codigo: 'f << b << " ";', vez: 2 },
    cuenta: { metodo: 'int Mezcla::natural', codigo: '} while (tramos > 1);' },
    end: { metodo: 'int Mezcla::natural', codigo: 'return pasadas;' },
  },
};

/**
 * Las líneas de Mezcla.cpp para cada nombre que usa el motor del algoritmo.
 * Lanza (y detiene el build) si falta un método, si un nombre del motor no tiene
 * búsqueda o si su código no aparece exactamente donde se espera.
 * `texto` sirve a los tests para probar un archivo cambiado.
 */
export function lineasDeMezcla(
  algoritmo: AlgoritmoMezcla,
  texto: string = leerArchivo(RUTA_MEZCLA, ARCHIVO_MEZCLA),
): LineaOrdenamiento[] {
  const busquedas = CODIGO[algoritmo];
  const lineas = texto.split('\n');
  const conCorchetes = aCorchetes(texto).split('\n');
  const error = (detalle: string) => new Error(`${ARCHIVO_MEZCLA} (${algoritmo}): ${detalle}`);

  /** Las líneas del método (de la cabecera al «}» de la columna 0), con su índice. */
  const delMetodo = (metodo: string) => {
    const inicio = lineas.findIndex((l) => l.startsWith(`${metodo}(`));
    if (inicio === -1) throw error(`no se encuentra el método ${metodo}.`);
    const fin = lineas.findIndex((l, n) => n > inicio && l.trimEnd() === '}');
    if (fin === -1) throw error(`el método ${metodo} no se cierra.`);
    return lineas
      .slice(inicio, fin)
      .map((l, k) => ({ indice: inicio + k, codigo: codigoSinComentario(l) }));
  };

  const nombres: readonly string[] = LINEAS_MEZCLA[algoritmo];
  return nombres.map((nombre) => {
    const busqueda = busquedas[nombre];
    if (busqueda === undefined) throw error(`el motor usa «${nombre}» y no tiene línea.`);
    const halladas = delMetodo(busqueda.metodo).filter((l) => l.codigo === busqueda.codigo);
    const vez = busqueda.vez;
    // Cuántas veces debe aparecer: 1 sin «vez»; con «vez», la mayor que pide la
    // tabla para ese código en ese método (una aparición de más también detiene).
    const veces = Object.values(busquedas)
      .filter((b) => b.metodo === busqueda.metodo && b.codigo === busqueda.codigo)
      .reduce((m, b) => Math.max(m, b.vez ?? 1), 1);
    const elegida = halladas.length === veces ? halladas[(vez ?? 1) - 1] : undefined;
    if (elegida === undefined) {
      throw error(
        `«${nombre}» busca «${busqueda.codigo}» en ${busqueda.metodo} ${veces === 1 ? 'una sola vez' : `${String(veces)} veces (toma la ${String(vez)}.ª)`} y aparece ${String(halladas.length)}.`,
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
