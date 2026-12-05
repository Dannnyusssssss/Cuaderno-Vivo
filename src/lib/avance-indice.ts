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

/** Primera línea del avance: dónde estás. */
export function textoDonde(numeros: readonly string[], actual: number): string {
  const numero = numeros[actual];
  if (numero !== undefined) return `Vas por ${numero}`;
  return 'Aún sin empezar';
}

/** Segunda línea del avance: cuántos viste en esta visita. */
export function textoCuenta(vistos: number, total: number): string {
  return `${String(vistos)} de ${String(total)} vistos en esta visita`;
}

/** Fracción para la barra (0 a 1), sin dividir por cero. */
export function fraccion(vistos: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, vistos / total));
}
