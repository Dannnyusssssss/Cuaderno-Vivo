// Los bloques grandes de una unidad no se maquetan antes del primer pintado
// (src/styles/diferido.css). Saltárselos tiene un precio: mientras no se dibujan,
// Chrome los deja fuera del árbol de accesibilidad y un lector de pantalla no
// encuentra sus títulos. Por eso dura poco: la isla de modos los dibuja de uno en
// uno, en los ratos libres, en cuanto la página ya se ve.

/** Bloques diferidos: los mismos que lista diferido.css (lo vigila un test). */
export const BLOQUES_DIFERIDOS = [
  'sim',
  'orden',
  'arbol',
  'hanoi',
  'pexp',
  'victoria',
  'estudio',
  'bloque-codigo',
  'huecos',
  'traza',
  'bug',
  'parsons',
  'propuesto',
  'quiz',
] as const;

export const SELECTOR_DIFERIDOS = BLOQUES_DIFERIDOS.map((b) => `.${b}`).join(',');

/** Lo más que espera un bloque a un rato libre, en milisegundos. */
export const ESPERA_MAXIMA_MS = 300;

/**
 * Dibuja los bloques en orden, uno por turno: entre turno y turno el navegador
 * puede atender al lector. `turno` programa el siguiente (inyectado para probarlo).
 */
export function dibujarPorTurnos<T>(
  bloques: readonly T[],
  dibujar: (bloque: T) => void,
  turno: (continuar: () => void) => void,
): void {
  const seguir = (i: number): void => {
    const bloque = bloques[i];
    if (bloque === undefined) return;
    turno(() => {
      dibujar(bloque);
      seguir(i + 1);
    });
  };
  seguir(0);
}
