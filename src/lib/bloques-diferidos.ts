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
  // Los de Estadística: ninguna otra materia usa estas clases. Las fórmulas sueltas
  // (.mat) no están: son bajas y van entre el texto, y al dibujarse lo movían.
  'codigo-r',
  'grafico',
  'calculadora',
  'explorador',
  'funciones-r',
  'formulas',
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

// Volver a «Completo» desde otro modo vuelve a mostrar casi toda la unidad: más de
// 13 000 elementos que restilar y maquetar en el mismo clic (unos 600 ms con la
// CPU lenta). Para que el clic responda, justo antes se marcan los hijos de cada
// sección (no sus títulos) con data-reanuda, que les pone content-visibility: auto
// (diferido.css): el clic solo maqueta lo que queda cerca de la pantalla, que se
// suelta tras el salto; el resto, de uno en uno, en ratos libres. Mientras dura,
// lo lejano falta en el árbol de accesibilidad, pero los títulos que son hijos de
// una sección siguen en él; al terminar, el árbol es el mismo que sin marcas.

/** Lo que se marca al volver a «Completo»: el contenido de las secciones, sin títulos. */
export const SELECTOR_REANUDAR = '.unidad__cuerpo > section > :not(h2, h3, h4)';

/**
 * Cerca de la pantalla: desde una pantalla por encima hasta dos por debajo, medido
 * con lo marcado aún reservando su alto. Lo que se suelta en el mismo clic.
 */
export function estaCerca(caja: { top: number; bottom: number }, altoPantalla: number): boolean {
  return caja.bottom > -altoPantalla && caja.top < 2 * altoPantalla;
}

/**
 * Cuánto desplazar la página tras soltar un bloque, dado su borde inferior antes y
 * después (relativo a la pantalla). Solo cuenta si estaba entero por encima: ahí
 * crecer empuja lo que se lee. Con anclaje de scroll el navegador ya lo compensó y
 * el borde no se movió (da 0); sin anclaje (Safari) se compensa a mano.
 */
export function compensarPorEncima(bordeAntes: number, bordeDespues: number): number {
  return bordeAntes <= 0 ? bordeDespues - bordeAntes : 0;
}

/**
 * Marca y suelta bloques; `cancelar` suelta ya lo pendiente y deja sin efecto los
 * turnos programados, para que otro cambio de modo no compita con uno a medias.
 * `marcar`, `soltar` y `turno` se inyectan para probarlo sin navegador.
 * `soltarEnTurno` suelta lo lejano, de a uno: ahí puede medir y compensar el
 * scroll (en el clic, medir entre bloque y bloque obligaría a maquetar cada vez).
 */
export function crearReanudacion<T>(
  marcar: (bloque: T) => void,
  soltar: (bloque: T) => void,
  turno: (continuar: () => void) => void,
  soltarEnTurno: (bloque: T) => void = soltar,
): {
  marcar: (bloques: readonly T[]) => void;
  soltar: (esCercano: (bloque: T) => boolean) => void;
  cancelar: () => void;
  pendientes: () => number;
} {
  let generacion = 0;
  let marcados: T[] = [];
  const pendientes = new Set<T>();
  const quitar = (bloque: T): void => {
    if (!pendientes.delete(bloque)) return;
    soltar(bloque);
  };
  const cancelar = (): void => {
    generacion += 1;
    marcados = [];
    for (const bloque of [...pendientes]) quitar(bloque);
  };
  return {
    marcar(bloques) {
      cancelar();
      marcados = [...bloques];
      for (const bloque of marcados) {
        pendientes.add(bloque);
        marcar(bloque);
      }
    },
    soltar(esCercano) {
      // Primero se decide con todo marcado y después se escribe: leer posiciones
      // entre escrituras obligaría a maquetar una vez por bloque.
      const cerca = marcados.map(esCercano);
      const cercanos = marcados.filter((_, i) => cerca[i]);
      const lejanos = marcados.filter((_, i) => !cerca[i]);
      marcados = [];
      cercanos.forEach(quitar);
      const propia = generacion;
      const quitarEnTurno = (bloque: T): void => {
        if (pendientes.delete(bloque)) soltarEnTurno(bloque);
      };
      dibujarPorTurnos(lejanos, quitarEnTurno, (continuar) => {
        turno(() => {
          if (propia === generacion) continuar();
        });
      });
    },
    cancelar,
    pendientes: () => pendientes.size,
  };
}
