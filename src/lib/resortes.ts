// Motor de resortes del estante: cada cuaderno tiene un resorte amortiguado que
// lo sube hacia un objetivo (la campana del puntero) y está acoplado con sus
// vecinos, así el movimiento se propaga como una ola. Lógica pura, sin DOM ni
// reloj: la isla le pasa el tiempo y lee las alzas.
//
// Sin asignaciones por cuadro: los arrays se reservan al crear el motor.
// Integración semi-implícita (Euler simpléctico) con paso fijo y acumulador:
// es determinista y casi no depende de los cuadros por segundo (solo el momento
// exacto del reposo). Para pantallas de más de 120 Hz, `alzaVisible` interpola
// entre el estado anterior y el actual, y así ningún cuadro se repite.

import type { ParametrosResortes } from '../config/movimiento.ts';

/**
 * Estado del motor. Los arrays y los demás campos son de solo lectura fuera de
 * este módulo: se cambian con `fijarCentros`, `fijarPuntero` y `avanzar`, que
 * validan y recalculan lo que haga falta.
 */
export interface Resortes {
  readonly cantidad: number;
  readonly parametros: ParametrosResortes;
  /** Alza de cada cuaderno, en píxeles (positivo = hacia arriba). */
  readonly alza: Float64Array;
  /** Alza en el paso anterior (para interpolar entre pasos). */
  readonly alzaPrevia: Float64Array;
  /** Velocidad de alza, en píxeles por segundo. */
  readonly velocidad: Float64Array;
  /** Alza que pide el puntero a cada cuaderno (sin contar el acople). */
  readonly objetivo: Float64Array;
  /** Posición horizontal del centro de cada cuaderno, en píxeles. */
  readonly centros: Float64Array;
  /** Aceleraciones del paso en curso (reservadas una vez). */
  readonly aceleracion: Float64Array;
  /** Rigidez (ω²) y fricción (2ζω) por unidad de masa. */
  readonly rigidez: number;
  readonly friccion: number;
  /** Puntero actual (px) o null si no hay. Interno: usar `fijarPuntero`. */
  puntero: number | null;
  /** Tiempo pendiente de simular (menos de un paso). Interno. */
  acumulado: number;
  /** En reposo el motor no hace nada hasta que cambie el puntero o los centros. Interno. */
  enReposo: boolean;
}

const finito = (valor: number): boolean => Number.isFinite(valor);

/**
 * Comprueba los parámetros; un valor imposible o una combinación inestable son
 * errores de configuración y fallan al crear el motor, no en pantalla.
 */
export function validarParametros(p: ParametrosResortes): void {
  const errores: string[] = [];
  const positivo = (nombre: keyof ParametrosResortes) => {
    const valor = p[nombre];
    if (!finito(valor) || valor <= 0) errores.push(`${nombre} debe ser un número positivo.`);
  };
  const noNegativo = (nombre: keyof ParametrosResortes) => {
    const valor = p[nombre];
    if (!finito(valor) || valor < 0) errores.push(`${nombre} no puede ser negativo.`);
  };
  positivo('frecuencia');
  positivo('radio');
  positivo('paso');
  positivo('tiempoMaximo');
  positivo('reposoDistancia');
  positivo('reposoVelocidad');
  noNegativo('alzaMaxima');
  noNegativo('giroPorVelocidad');
  noNegativo('giroMaximo');
  if (!finito(p.amortiguamiento) || p.amortiguamiento <= 0 || p.amortiguamiento > 2) {
    errores.push('amortiguamiento debe estar entre 0 (excluido) y 2.');
  }
  if (!finito(p.acople) || p.acople < 0 || p.acople > 1) {
    errores.push('acople debe estar entre 0 y 1.');
  }
  if (finito(p.paso) && finito(p.tiempoMaximo) && p.tiempoMaximo < p.paso) {
    errores.push('tiempoMaximo no puede ser menor que paso.');
  }
  if (errores.length === 0 && !esEstable(p)) {
    errores.push('el paso es demasiado grande para esta rigidez y fricción (inestable).');
  }
  if (errores.length > 0) throw new Error(`Resortes: ${errores.join(' ')}`);
}

/**
 * Estabilidad de Euler semi-implícito con fricción, en el modo más exigente (los
 * vecinos alternos multiplican rigidez y fricción por 1 + 4·acople). Cada modo
 * es estable si c·h < 2 y ω²h² + 2·c·h < 4; se exige la mitad, con margen, para
 * que la integración tampoco añada oscilaciones propias cerca del límite.
 */
function esEstable(p: ParametrosResortes): boolean {
  const omega = 2 * Math.PI * p.frecuencia;
  const factor = 1 + 4 * p.acople;
  const friccionMaxima = 2 * p.amortiguamiento * omega * factor;
  const ch = friccionMaxima * p.paso;
  const w2h2 = omega * omega * factor * p.paso * p.paso;
  return ch < 1 && w2h2 + 2 * ch < 2;
}

/** Crea el motor para `cantidad` cuadernos, todos en reposo y abajo. */
export function crearResortes(cantidad: number, parametros: ParametrosResortes): Resortes {
  if (!Number.isInteger(cantidad) || cantidad < 0) {
    throw new Error(`Resortes: cantidad inválida (${String(cantidad)}).`);
  }
  validarParametros(parametros);
  const omega = 2 * Math.PI * parametros.frecuencia;
  return {
    cantidad,
    parametros,
    alza: new Float64Array(cantidad),
    alzaPrevia: new Float64Array(cantidad),
    velocidad: new Float64Array(cantidad),
    objetivo: new Float64Array(cantidad),
    centros: new Float64Array(cantidad),
    aceleracion: new Float64Array(cantidad),
    rigidez: omega * omega,
    friccion: 2 * parametros.amortiguamiento * omega,
    puntero: null,
    acumulado: 0,
    enReposo: true,
  };
}

/** Recalcula el objetivo de cada cuaderno con la campana del puntero. */
function calcularObjetivos(r: Resortes): void {
  const { alzaMaxima, radio } = r.parametros;
  const dosSigma2 = 2 * radio * radio;
  for (let i = 0; i < r.cantidad; i++) {
    if (r.puntero === null) {
      r.objetivo[i] = 0;
    } else {
      const d = (r.centros[i] ?? 0) - r.puntero;
      r.objetivo[i] = alzaMaxima * Math.exp(-(d * d) / dosSigma2);
    }
  }
}

/**
 * Posiciones horizontales de los centros (se miden al cargar y al cambiar el
 * tamaño, no en cada cuadro). Valores no finitos son un error.
 */
export function fijarCentros(r: Resortes, centros: ArrayLike<number>): void {
  if (centros.length !== r.cantidad) {
    throw new Error(
      `Resortes: se esperaban ${String(r.cantidad)} centros y llegaron ${String(centros.length)}.`,
    );
  }
  for (let i = 0; i < r.cantidad; i++) {
    const valor = centros[i] ?? Number.NaN;
    if (!finito(valor)) throw new Error(`Resortes: el centro ${String(i)} no es un número finito.`);
  }
  for (let i = 0; i < r.cantidad; i++) r.centros[i] = centros[i] ?? 0;
  calcularObjetivos(r);
  r.enReposo = false;
}

/**
 * Posición horizontal del puntero (px) o null cuando sale del estante. Un valor
 * no finito (evento raro) cuenta como «sin puntero».
 */
export function fijarPuntero(r: Resortes, x: number | null): void {
  const puntero = x !== null && finito(x) ? x : null;
  if (puntero === r.puntero) return;
  r.puntero = puntero;
  calcularObjetivos(r);
  r.enReposo = false;
}

/**
 * Aceleración de cada cuaderno: su resorte hacia el objetivo, su fricción y el
 * acople con los vecinos (diferencia de alza y de velocidad, en la misma
 * proporción, para que el acople no reste amortiguamiento a ningún modo).
 */
function calcularAceleraciones(r: Resortes): void {
  const { rigidez: k, friccion: c, cantidad: n } = r;
  const acople = r.parametros.acople;
  const { alza: y, velocidad: v, objetivo: t, aceleracion: a } = r;
  for (let i = 0; i < n; i++) {
    const yi = y[i] ?? 0;
    const vi = v[i] ?? 0;
    let difY = 0;
    let difV = 0;
    if (i > 0) {
      difY += (y[i - 1] ?? 0) - yi;
      difV += (v[i - 1] ?? 0) - vi;
    }
    if (i < n - 1) {
      difY += (y[i + 1] ?? 0) - yi;
      difV += (v[i + 1] ?? 0) - vi;
    }
    a[i] = -k * (yi - (t[i] ?? 0)) - c * vi + acople * (k * difY + c * difV);
  }
}

function darPaso(r: Resortes, dt: number): void {
  r.alzaPrevia.set(r.alza);
  calcularAceleraciones(r);
  for (let i = 0; i < r.cantidad; i++) {
    const v = (r.velocidad[i] ?? 0) + (r.aceleracion[i] ?? 0) * dt;
    r.velocidad[i] = v;
    r.alza[i] = (r.alza[i] ?? 0) + v * dt;
  }
}

/** Si algo dejó de ser finito (estado manipulado), vuelve abajo y quieto. */
function sanear(r: Resortes): void {
  for (let i = 0; i < r.cantidad; i++) {
    if (!finito(r.alza[i] ?? Number.NaN) || !finito(r.velocidad[i] ?? Number.NaN)) {
      r.alza.fill(0);
      r.alzaPrevia.fill(0);
      r.velocidad.fill(0);
      return;
    }
  }
}

/**
 * ¿Todas las fuerzas netas y velocidades están bajo el umbral de reposo? La
 * fuerza se compara con rigidez × reposoDistancia: sin acople, eso es estar a
 * menos de reposoDistancia del objetivo. Las comparaciones están escritas para
 * que un NaN nunca cuente como quieto.
 */
function quieto(r: Resortes): boolean {
  calcularAceleraciones(r);
  const limiteFuerza = r.rigidez * r.parametros.reposoDistancia;
  const limiteVelocidad = r.parametros.reposoVelocidad;
  for (let i = 0; i < r.cantidad; i++) {
    if (!(Math.abs(r.aceleracion[i] ?? Number.NaN) < limiteFuerza)) return false;
    if (!(Math.abs(r.velocidad[i] ?? Number.NaN) < limiteVelocidad)) return false;
  }
  return true;
}

/**
 * Avanza la simulación `segundos` (el tiempo desde el cuadro anterior). Un valor
 * negativo o no finito no avanza; uno enorme se recorta a `tiempoMaximo`.
 * Devuelve si sigue en movimiento: con false, la isla deja de pedir cuadros.
 */
export function avanzar(r: Resortes, segundos: number): boolean {
  if (r.enReposo) return false;
  const { paso, tiempoMaximo } = r.parametros;
  const dt = finito(segundos) && segundos > 0 ? Math.min(segundos, tiempoMaximo) : 0;
  r.acumulado += dt;
  while (r.acumulado >= paso) {
    darPaso(r, paso);
    r.acumulado -= paso;
  }
  sanear(r);
  if (quieto(r)) {
    r.velocidad.fill(0);
    r.alzaPrevia.set(r.alza);
    r.acumulado = 0;
    r.enReposo = true;
    return false;
  }
  return true;
}

/**
 * Alza que se pinta: interpolada entre el paso anterior y el actual según el
 * tiempo acumulado (en reposo, el alza tal cual).
 */
export function alzaVisible(r: Resortes, i: number): number {
  const actual = r.alza[i] ?? 0;
  const previa = r.alzaPrevia[i] ?? actual;
  const fraccion = r.acumulado / r.parametros.paso;
  return previa + (actual - previa) * fraccion;
}

/** Inclinación del cuaderno `i` en grados: proporcional a su velocidad, con tope. */
export function giro(r: Resortes, i: number): number {
  const { giroPorVelocidad, giroMaximo } = r.parametros;
  const valor = (r.velocidad[i] ?? 0) * giroPorVelocidad;
  return Math.max(-giroMaximo, Math.min(giroMaximo, valor));
}
