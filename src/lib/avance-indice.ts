// Avance de la visita en el índice de subtemas (DESIGN.md §4.4): lógica pura
// de la isla del índice (src/islands/avance-indice.ts), aparte para probarla sin DOM.
// No se guarda nada: el avance vale para esta visita.

/** Parte de la altura de la ventana donde un título cuenta como «ya llegaste». */
export const LINEA_ACTUAL = 0.35;

/** Segundos seguidos como subtema actual para contarlo como visto. */
export const SEGUNDOS_PARA_VISTO = 8;

/**
 * Índice del subtema actual: el último cuyo título ya pasó la línea (su borde de
 * arriba está en `linea` px o más arriba). `null` en un título que no se ve (su
 * modo lo oculta): no cuenta. -1 si todavía no se llegó a ninguno.
 */
export function subtemaActual(tops: readonly (number | null)[], linea: number): number {
  let actual = -1;
  tops.forEach((top, i) => {
    if (top !== null && top <= linea) actual = i;
  });
  return actual;
}

/**
 * ¿La entrada número `indice` puede contar como vista? Solo los subtemas, que van
 * primero en el índice; las secciones fijas que siguen solo se recorren.
 */
export function cuentaComoVisto(indice: number, totalSubtemas: number): boolean {
  return Number.isInteger(indice) && indice >= 0 && indice < totalSubtemas;
}

/** Primera línea del avance: dónde estás (el número del subtema o el nombre de la sección). */
export function textoDonde(etiquetas: readonly string[], actual: number): string {
  const etiqueta = etiquetas[actual];
  if (etiqueta !== undefined) return `Vas por ${etiqueta}`;
  return 'Aún sin empezar';
}

/** Segunda línea del avance: cuántos viste en esta visita. */
export function textoCuenta(vistos: number, total: number): string {
  return `${String(vistos)} de ${String(total)} vistos en esta visita`;
}

/** Aire que se deja sobre y bajo la entrada actual al traerla a la vista dentro del índice. */
export const MARGEN_A_LA_VISTA = 24;

/**
 * Cuánto desplazar el índice (cuando se desplaza por dentro) para que la entrada
 * actual quede a la vista con `margen` px de aire: negativo sube, positivo baja,
 * 0 si ya se ve entera. Si no cabe, manda su borde de arriba.
 */
export function desplazamientoParaVer(
  entrada: { readonly arriba: number; readonly abajo: number },
  caja: { readonly arriba: number; readonly abajo: number },
  margen = MARGEN_A_LA_VISTA,
): number {
  if (entrada.arriba < caja.arriba + margen) return entrada.arriba - (caja.arriba + margen);
  if (entrada.abajo > caja.abajo - margen) {
    const bajar = entrada.abajo - (caja.abajo - margen);
    // Nunca tanto que su borde de arriba salga por arriba.
    return Math.min(bajar, entrada.arriba - (caja.arriba + margen));
  }
  return 0;
}

/** Fracción para la barra (0 a 1), sin dividir por cero. */
export function fraccion(vistos: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, vistos / total));
}
