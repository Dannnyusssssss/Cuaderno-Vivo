// Tramos de relleno del simulador de memoria (vista enfocada, Hito 3.3 A1): las
// líneas de lectura y validación de datos con leerEntero (o leerFraccion) colapsan en una línea
// resumen. Es dato de cada escenario y se valida aquí, en el build (lo llama
// SimuladorMemoria.astro) y en los tests, con lista blanca y topes: un tramo mal
// escrito detiene el build en vez de esconder código que importa.

import type { TramoRelleno } from '../engines/escenarios/index.ts';

/** Máximo de tramos por variante. */
export const TRAMOS_RELLENO_MAX = 10;
/** Largo máximo del resumen (una línea corta en el código). */
export const RESUMEN_RELLENO_MAX = 80;
/** Letras, números, espacio y puntuación de texto corriente; nada de marcas ni símbolos raros. */
const RESUMEN_PERMITIDO = /^[\p{L}\p{N}][\p{L}\p{N} ,.;:()¿?¡!-]*[\p{L}\p{N})]$/u;
/** Criterio del relleno: el tramo lee datos con leerEntero o leerFraccion (lista blanca). */
const LEE_DATOS = /\b(?:leerEntero|leerFraccion)\s*\(/;
/** Forma del tramo: empieza en el while o el if de la lectura y termina en su llave. */
const EMPIEZA = /^\s*(while|if) \(/;
const TERMINA = /^\s*\}\s*$/;

/** Cadenas, caracteres y comentarios de línea: sus llaves no cuentan. */
const SIN_LLAVES = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\/\/.*$/g;

/**
 * ¿Las líneas desde..hasta forman un único bloque? Una vez abierta la primera
 * llave, la profundidad no vuelve a 0 hasta la última línea, y ahí queda en 0.
 * Así un tramo no puede abarcar dos lecturas y lo que hay entre ellas.
 */
function esUnSoloBloque(
  desde: number,
  hasta: number,
  textoDeLinea: (numero: number) => string,
): boolean {
  let profundidad = 0;
  let abierto = false;
  for (let n = desde; n <= hasta; n++) {
    for (const c of textoDeLinea(n).replace(SIN_LLAVES, '')) {
      if (c === '{') profundidad++;
      else if (c === '}') profundidad--;
      if (profundidad < 0) return false;
    }
    if (profundidad > 0) abierto = true;
    if (abierto && profundidad === 0 && n !== hasta) return false;
  }
  return abierto && profundidad === 0;
}

/**
 * Comprueba los tramos de relleno de un código de archivo. `desde` y `hasta` son
 * las líneas del archivo que muestra la variante; `textoDeLinea(n)` devuelve el
 * texto de la línea n del archivo. Lanza un Error que nombra la variante.
 */
export function validarRelleno(
  tramos: readonly TramoRelleno[] | undefined,
  codigo: { readonly desde: number; readonly hasta: number },
  textoDeLinea: (numero: number) => string,
  nombre: string,
): void {
  if (tramos === undefined) return;
  const falla = (motivo: string): never => {
    throw new Error(`${nombre}: relleno inválido: ${motivo}.`);
  };
  const crudo: unknown = tramos;
  if (!Array.isArray(crudo)) falla('no es una lista');
  if (tramos.length === 0) falla('lista vacía (sin relleno, se omite el campo)');
  if (tramos.length > TRAMOS_RELLENO_MAX) {
    falla(`más de ${String(TRAMOS_RELLENO_MAX)} tramos`);
  }
  let anterior = codigo.desde - 1;
  for (const t of tramos) {
    // Como unknown: el dato puede venir mal escrito aunque el tipo diga otra cosa.
    const d: unknown = t.desde;
    const h: unknown = t.hasta;
    const texto: unknown = t.resumen;
    if (
      typeof d !== 'number' ||
      typeof h !== 'number' ||
      !Number.isInteger(d) ||
      !Number.isInteger(h)
    ) {
      return falla('líneas no enteras');
    }
    const rango = `${String(d)}–${String(h)}`;
    if (d >= h) falla(`el tramo ${rango} debe tener al menos dos líneas`);
    if (d < codigo.desde || h > codigo.hasta) falla(`el tramo ${rango} sale del código mostrado`);
    if (d <= anterior) falla(`el tramo ${rango} no va en orden o se solapa con el anterior`);
    anterior = h;
    if (typeof texto !== 'string') return falla(`el tramo ${rango} no tiene resumen`);
    if (texto.length > RESUMEN_RELLENO_MAX) {
      falla(`el resumen de ${rango} pasa de ${String(RESUMEN_RELLENO_MAX)} caracteres`);
    }
    if (!RESUMEN_PERMITIDO.test(texto)) {
      falla(`el resumen de ${rango} tiene caracteres no permitidos`);
    }
    let leeDatos = false;
    for (let n = d; n <= h; n++) {
      if (LEE_DATOS.test(textoDeLinea(n))) leeDatos = true;
    }
    if (!leeDatos) falla(`el tramo ${rango} no lee datos con leerEntero ni leerFraccion`);
    if (!EMPIEZA.test(textoDeLinea(d)) || !TERMINA.test(textoDeLinea(h))) {
      falla(`el tramo ${rango} debe ir del while o if de la lectura a su llave de cierre`);
    }
    if (!esUnSoloBloque(d, h, textoDeLinea)) {
      falla(`el tramo ${rango} debe ser un solo bloque (sus llaves se cierran en la última línea)`);
    }
  }
}
