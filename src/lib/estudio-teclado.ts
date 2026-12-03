// Teclado y toque de «Estudio» (lógica pura; la isla src/islands/estudio.ts la
// aplica). ↑ y ↓ pasan al tramo anterior o siguiente, Inicio y Fin van al
// primero y al último. Sin nada elegido, ↑ o ↓ eligen el tramo de la línea que
// tiene el foco (decisión del usuario, Hito 3.1 C0). En los bordes no da la
// vuelta: el lector sabe que llegó al final.

export const TECLAS_ESTUDIO = ['ArrowDown', 'ArrowUp', 'Home', 'End'] as const;

/**
 * El tramo que queda elegido tras pulsar `tecla`, o null si la tecla no es de
 * navegación (la isla la deja pasar). `total` es la cantidad de tramos (> 0) y
 * `foco`, el tramo de la línea enfocada (si se sabe).
 */
export function tramoTrasTecla(
  total: number,
  actual: number | null,
  tecla: string,
  foco: number | null = null,
): number | null {
  if (!Number.isInteger(total) || total <= 0) return null;
  const ultimo = total - 1;
  const enRango = (n: number | null): n is number =>
    n !== null && Number.isInteger(n) && n >= 0 && n <= ultimo;
  if (actual === null && (tecla === 'ArrowDown' || tecla === 'ArrowUp') && enRango(foco))
    return foco;
  switch (tecla) {
    case 'ArrowDown':
      return actual === null ? 0 : Math.min(actual + 1, ultimo);
    case 'ArrowUp':
      return actual === null ? ultimo : Math.max(actual - 1, 0);
    case 'Home':
      return 0;
    case 'End':
      return ultimo;
    default:
      return null;
  }
}

/** Tocar o hacer clic en un tramo lo elige; tocar el que ya está elegido lo suelta. */
export function tramoTrasToque(actual: number | null, tocado: number): number | null {
  return tocado === actual ? null : tocado;
}
