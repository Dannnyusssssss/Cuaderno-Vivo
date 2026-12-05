// Cuánto desplazar la caja del código del simulador para que la línea activa
// quede a la vista (Hito 3.3 A1). Lógica pura, sin DOM: la isla le pasa las
// medidas y aplica el resultado solo a la caja, nunca a la página.

export interface MedidasLinea {
  /** Borde superior de la línea dentro del contenido de la caja (px). */
  readonly arriba: number;
  /** Alto de la línea (px). */
  readonly alto: number;
  /** Desplazamiento actual de la caja (px). */
  readonly desplazada: number;
  /** Alto visible de la caja (px). */
  readonly altoCaja: number;
}

/**
 * Devuelve el desplazamiento nuevo, o null si la línea ya se ve entera. La
 * línea queda a un tercio del borde superior (se ve lo que viene después) y
 * nunca se pide un desplazamiento negativo. Con medidas que no son números
 * finitos no se mueve nada.
 */
export function desplazamientoParaLinea(m: MedidasLinea): number | null {
  const { arriba, alto, desplazada, altoCaja } = m;
  if (![arriba, alto, desplazada, altoCaja].every(Number.isFinite) || altoCaja <= 0) return null;
  if (arriba >= desplazada && arriba + alto <= desplazada + altoCaja) return null;
  return Math.max(0, arriba - altoCaja / 3);
}
