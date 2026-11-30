// Parámetros del movimiento con física (resortes). Son datos: el motor está en
// src/lib/resortes.ts y la isla del estante los usa tal cual. Los valores de
// sensación (alza, radio, giro) se ajustan en el navegador; el sobrepaso que
// permite DESIGN.md (≤ 3 %) lo vigila un test.

export interface ParametrosResortes {
  /** Frecuencia natural del resorte de cada cuaderno, en hercios. */
  readonly frecuencia: number;
  /** Razón de amortiguamiento ζ (1 = crítico). 0,8 da un sobrepaso de ~1,5 %. */
  readonly amortiguamiento: number;
  /**
   * Acople con los vecinos, como fracción de la rigidez propia (0 = sin acople).
   * Se amortigua en la misma proporción, así ningún modo de la ola queda menos
   * amortiguado que un cuaderno suelto.
   */
  readonly acople: number;
  /** Cuánto sube el cuaderno que está justo bajo el puntero, en píxeles. */
  readonly alzaMaxima: number;
  /** Radio de influencia del puntero (desviación de la campana), en píxeles. */
  readonly radio: number;
  /** Grados de inclinación por cada píxel por segundo de velocidad de alza. */
  readonly giroPorVelocidad: number;
  /** Inclinación máxima, en grados (en los dos sentidos). */
  readonly giroMaximo: number;
  /** Paso fijo de integración, en segundos. */
  readonly paso: number;
  /** Tiempo máximo que se simula de una vez (vuelta de una pestaña oculta), en segundos. */
  readonly tiempoMaximo: number;
  /**
   * Reposo: cuando la fuerza neta de cada cuaderno es menor que rigidez ×
   * reposoDistancia (sin acople, estar a menos de esa distancia del objetivo, en
   * px) y su velocidad es menor que reposoVelocidad (px/s). El alza no se ajusta
   * al equilibrio: queda donde estaba, a una fracción de píxel.
   */
  readonly reposoDistancia: number;
  readonly reposoVelocidad: number;
}

/** El estante de la portada (DESIGN.md §4.1 y §6). */
export const RESORTES_ESTANTE: ParametrosResortes = {
  frecuencia: 2.2,
  amortiguamiento: 0.8,
  acople: 0.3,
  // Contenida: junto con el destacado del estante cabe en la reserva sobre la
  // fila y nunca pisa la barra de filtros.
  alzaMaxima: 24,
  radio: 110,
  giroPorVelocidad: 0.02,
  giroMaximo: 4,
  paso: 1 / 120,
  tiempoMaximo: 0.1,
  reposoDistancia: 0.05,
  reposoVelocidad: 0.5,
};
