// Alto que se reserva para un bloque de código mientras no se dibuja
// (src/styles/diferido.css). El alto de un Estudio, de unos huecos o del código
// completo depende sobre todo de cuántas líneas tiene su archivo (en el código
// completo, el de la primera pestaña, que es el que se ve): el build las agrupa en tramos y pone el
// número de tramo en `data-tramo-alto`; el CSS lo pasa a una altura aproximada.
// Son atributos y reglas fijas porque la CSP no admite estilos en línea.

/** Líneas que abarca cada tramo. */
export const LINEAS_POR_TRAMO = 20;
/** Último tramo con regla en diferido.css (cubre hasta 400 líneas). */
export const TRAMOS_ALTO = 20;

/** Tramo (1 a TRAMOS_ALTO) de un archivo de `lineas` líneas; los más largos usan el último. */
export function tramoDeAlto(lineas: number): number {
  if (!Number.isInteger(lineas) || lineas < 1) {
    throw new Error(`tramoDeAlto: cantidad de líneas no válida (${String(lineas)}).`);
  }
  return Math.min(Math.ceil(lineas / LINEAS_POR_TRAMO), TRAMOS_ALTO);
}

/** Líneas que representa un tramo en el CSS: las de su mitad. */
export function lineasDelTramo(tramo: number): number {
  return tramo * LINEAS_POR_TRAMO - LINEAS_POR_TRAMO / 2;
}
