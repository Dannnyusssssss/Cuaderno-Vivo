// Giro de una ficha: un resorte amortiguado sobre un solo ángulo (en grados).
// Lógica pura, sin DOM ni reloj: la isla le pasa el tiempo y lee el ángulo.
// Mismo patrón que `resortes.ts`: Euler semi-implícito con paso fijo y
// acumulador, tiempo recortado, saneo de valores no finitos, interpolación
// entre pasos para pantallas rápidas y reposo por umbral.

import type { ParametrosGiro } from '../config/movimiento.ts';

/** Estado del giro. Se cambia solo con las funciones de este módulo. */
export interface Giro {
  readonly parametros: ParametrosGiro;
  /** Ángulo actual y el del paso anterior (para interpolar), en grados. */
  angulo: number;
  anguloPrevio: number;
  /** Velocidad angular, en grados por segundo. */
  velocidad: number;
  /** Ángulo hacia el que tira el resorte. */
  objetivo: number;
  /** Rigidez (ω²) y fricción (2ζω). */
  readonly rigidez: number;
  readonly friccion: number;
  /** Tiempo pendiente de simular (menos de un paso). */
  acumulado: number;
  enReposo: boolean;
}

const finito = (valor: number): boolean => Number.isFinite(valor);

/** Comprueba los parámetros; un valor imposible o inestable falla al crear el giro. */
export function validarParametros(p: ParametrosGiro): void {
  const errores: string[] = [];
  const positivo = (nombre: keyof ParametrosGiro) => {
    const valor = p[nombre];
    if (!finito(valor) || valor <= 0) errores.push(`${nombre} debe ser un número positivo.`);
  };
  positivo('frecuencia');
  positivo('paso');
  positivo('tiempoMaximo');
  positivo('proyeccion');
  positivo('velocidadMaxima');
  positivo('saltoMaximo');
  positivo('reposoAngulo');
  positivo('reposoVelocidad');
  if (!finito(p.amortiguamiento) || p.amortiguamiento <= 0 || p.amortiguamiento > 2) {
    errores.push('amortiguamiento debe estar entre 0 (excluido) y 2.');
  }
  if (finito(p.paso) && finito(p.tiempoMaximo) && p.tiempoMaximo < p.paso) {
    errores.push('tiempoMaximo no puede ser menor que paso.');
  }
  if (errores.length === 0) {
    // Estabilidad de Euler semi-implícito (c·h < 2 y ω²h² + 2·c·h < 4), exigiendo
    // la mitad como margen, igual que el motor de resortes.
    const omega = 2 * Math.PI * p.frecuencia;
    const ch = 2 * p.amortiguamiento * omega * p.paso;
    const w2h2 = omega * omega * p.paso * p.paso;
    if (!(ch < 1 && w2h2 + 2 * ch < 2)) {
      errores.push('el paso es demasiado grande para esta rigidez y fricción (inestable).');
    }
  }
  if (errores.length > 0) throw new Error(`Giro: ${errores.join(' ')}`);
}

/** Crea el giro quieto en `anguloInicial` (no finito cuenta como 0). */
export function crearGiro(anguloInicial: number, p: ParametrosGiro): Giro {
  validarParametros(p);
  const omega = 2 * Math.PI * p.frecuencia;
  const angulo = finito(anguloInicial) ? anguloInicial : 0;
  return {
    parametros: p,
    angulo,
    anguloPrevio: angulo,
    velocidad: 0,
    objetivo: angulo,
    rigidez: omega * omega,
    friccion: 2 * p.amortiguamiento * omega,
    acumulado: 0,
    enReposo: true,
  };
}

/** Nuevo objetivo; un valor no finito se ignora. */
export function fijarObjetivo(g: Giro, angulo: number): void {
  if (!finito(angulo) || angulo === g.objetivo) return;
  g.objetivo = angulo;
  g.enReposo = false;
}

/** El usuario mueve la ficha directo: ángulo y objetivo coinciden, sin velocidad. */
export function arrastrar(g: Giro, angulo: number): void {
  if (!finito(angulo)) return;
  g.angulo = angulo;
  g.anguloPrevio = angulo;
  g.objetivo = angulo;
  g.velocidad = 0;
  g.acumulado = 0;
  g.enReposo = true;
}

const acotar = (valor: number, limite: number): number =>
  Math.max(-limite, Math.min(limite, valor));

/**
 * Suelta la ficha con la velocidad (°/s) que llevaba el dedo: el objetivo se
 * proyecta hacia donde iba y el resorte arranca con esa velocidad.
 */
export function soltar(g: Giro, velocidad: number): void {
  const { velocidadMaxima, proyeccion, saltoMaximo } = g.parametros;
  const v = finito(velocidad) ? acotar(velocidad, velocidadMaxima) : 0;
  g.velocidad = v;
  g.objetivo = g.angulo + acotar(v * proyeccion, saltoMaximo);
  g.acumulado = 0;
  g.anguloPrevio = g.angulo;
  g.enReposo = false;
}

function darPaso(g: Giro, dt: number): void {
  g.anguloPrevio = g.angulo;
  const aceleracion = -g.rigidez * (g.angulo - g.objetivo) - g.friccion * g.velocidad;
  g.velocidad += aceleracion * dt;
  g.angulo += g.velocidad * dt;
}

/** Si algo dejó de ser finito, queda quieto en el objetivo (o en 0 si tampoco lo es). */
function sanear(g: Giro): void {
  if (finito(g.angulo) && finito(g.velocidad) && finito(g.objetivo)) return;
  if (!finito(g.objetivo)) g.objetivo = 0;
  g.angulo = g.objetivo;
  g.anguloPrevio = g.objetivo;
  g.velocidad = 0;
}

/**
 * Avanza `segundos`. Negativo o no finito no avanza; enorme se recorta a
 * `tiempoMaximo`. Devuelve si sigue moviéndose (con false, no hay que pedir cuadros).
 */
export function avanzarGiro(g: Giro, segundos: number): boolean {
  if (g.enReposo) return false;
  const { paso, tiempoMaximo, reposoAngulo, reposoVelocidad } = g.parametros;
  const dt = finito(segundos) && segundos > 0 ? Math.min(segundos, tiempoMaximo) : 0;
  g.acumulado += dt;
  while (g.acumulado >= paso) {
    darPaso(g, paso);
    g.acumulado -= paso;
  }
  sanear(g);
  // Las comparaciones están escritas para que un NaN nunca cuente como quieto.
  if (Math.abs(g.angulo - g.objetivo) < reposoAngulo && Math.abs(g.velocidad) < reposoVelocidad) {
    g.angulo = g.objetivo;
    g.anguloPrevio = g.objetivo;
    g.velocidad = 0;
    g.acumulado = 0;
    g.enReposo = true;
    return false;
  }
  return true;
}

/** Ángulo que se pinta: interpolado entre el paso anterior y el actual. */
export function anguloVisible(g: Giro): number {
  if (g.enReposo) return g.angulo;
  const fraccion = g.acumulado / g.parametros.paso;
  return g.anguloPrevio + (g.angulo - g.anguloPrevio) * fraccion;
}
