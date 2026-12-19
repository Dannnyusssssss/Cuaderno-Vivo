// Simulacro de un parcial: lógica pura que comparten la página, su isla y los tests.
//
// Se guarda solo el último intento: qué preguntas se acertaron y cuáles no, por su
// identificador. Nunca lo que se escribió, ni el tiempo, ni la fecha.

import { esSlugMateria } from '../config/site.ts';
import { escribir, leer, obtenerAlmacen, type Almacen, type DefinicionClave } from './storage.ts';
import { error, ok, type Validador } from './validation.ts';

/** Los identificadores de las preguntas del último intento. Las que quedaron en blanco van en `mal`. */
export interface Intento {
  readonly bien: readonly string[];
  readonly mal: readonly string[];
}

const SIN_INTENTO: Intento = { bien: [], mal: [] };

/** Tope de preguntas guardadas por intento. */
export const MAX_PREGUNTAS = 40;
const ID = /^[0-9a-f]{8}$/;

/**
 * Lista blanca de lo leído del navegador: un objeto con las dos listas y nada más,
 * identificadores bien formados y ninguno repetido ni en las dos. Si algo no cuadra,
 * se descarta entero.
 */
export const validarIntento: Validador<Intento> = (entrada) => {
  if (typeof entrada !== 'object' || entrada === null || Array.isArray(entrada)) {
    return error('El intento no es un objeto.');
  }
  const claves = Object.keys(entrada);
  if (claves.length !== 2 || !Object.hasOwn(entrada, 'bien') || !Object.hasOwn(entrada, 'mal')) {
    return error('El intento no tiene justo sus dos listas.');
  }
  const { bien, mal } = entrada as Record<'bien' | 'mal', unknown>;
  if (!Array.isArray(bien) || !Array.isArray(mal)) return error('El intento no trae dos listas.');
  if (bien.length + mal.length > MAX_PREGUNTAS) return error('Tiene demasiadas preguntas.');
  const vistos = new Set<string>();
  for (const id of (bien as readonly unknown[]).concat(mal)) {
    if (typeof id !== 'string' || !ID.test(id) || vistos.has(id)) {
      return error('Hay una pregunta mal formada o repetida.');
    }
    vistos.add(id);
  }
  return ok({ bien: [...(bien as string[])], mal: [...(mal as string[])] });
};

/** `cuaderno:v1:simulacro:<materia>:<parcial>`. Solo materias del sitio y parciales de 1 a 9. */
export function claveSimulacro(materia: string, parcial: number): DefinicionClave<Intento> {
  if (!esSlugMateria(materia)) throw new Error(`claveSimulacro: materia no válida «${materia}».`);
  if (!Number.isSafeInteger(parcial) || parcial < 1 || parcial > 9) {
    throw new Error(`claveSimulacro: parcial no válido (${String(parcial)}).`);
  }
  return {
    nombre: `simulacro:${materia}:${String(parcial)}`,
    version: 1,
    validar: validarIntento,
    porDefecto: SIN_INTENTO,
  };
}

/**
 * El último intento, solo si es de estas mismas preguntas: si el simulacro cambió
 * desde entonces, la cuenta ya no se puede comparar y no se muestra.
 */
export function leerIntento(
  clave: DefinicionClave<Intento>,
  ids: readonly string[],
  almacen: Almacen | null = obtenerAlmacen(),
): Intento | undefined {
  const intento = leer(clave, almacen);
  const guardados = new Set([...intento.bien, ...intento.mal]);
  return ids.length > 0 && guardados.size === ids.length && ids.every((id) => guardados.has(id))
    ? intento
    : undefined;
}

/** Reemplaza el intento anterior. Devuelve false si no se pudo guardar. */
export function guardarIntento(
  clave: DefinicionClave<Intento>,
  intento: Intento,
  almacen: Almacen | null = obtenerAlmacen(),
): boolean {
  return escribir(clave, intento, almacen);
}

/** «la 3», «la 3 y la 7», «la 3, la 7 y la 12». */
export function enumerar(numeros: readonly number[]): string {
  const partes = numeros.map((n) => `la ${String(n)}`);
  const ultima = partes.pop() ?? '';
  return partes.length === 0 ? ultima : `${partes.join(', ')} y ${ultima}`;
}

/** «Tu último intento: 12 de 16. Fallaste la 3 y la 7.» `ids` va en el orden de la página. */
export function resumenIntento(intento: Intento, ids: readonly string[]): string {
  const falladas = ids.flatMap((id, i) => (intento.mal.includes(id) ? [i + 1] : []));
  const base = `Tu último intento: ${String(ids.length - falladas.length)} de ${String(ids.length)}.`;
  return falladas.length === 0
    ? `${base} No fallaste ninguna.`
    : `${base} Fallaste ${enumerar(falladas)}.`;
}

// ---------------------------------------------------------------------------
// Temporizador opcional: cuenta hacia atrás y avisa; nunca cierra ni corrige.

/** Minutos que se pueden elegir. */
export const DURACIONES = [45, 60, 90] as const;

/** Segundos que faltan (hacia arriba: «1:00» dura un segundo entero y 0 es el final). */
export const segundosQueFaltan = (fin: number, ahora: number): number =>
  Math.max(0, Math.ceil((fin - ahora) / 1000));

/** «59:05», «1:30:00». */
export function formatoReloj(segundos: number): string {
  const dos = (n: number): string => String(n).padStart(2, '0');
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  return horas > 0
    ? `${String(horas)}:${dos(minutos)}:${dos(segundos % 60)}`
    : `${String(minutos)}:${dos(segundos % 60)}`;
}

/**
 * Qué anunciar al pasar de `antes` a `ahora` segundos; undefined casi siempre. Si la
 * pestaña estuvo dormida y se cruzaron varios avisos, solo el último.
 */
export function avisoReloj(antes: number, ahora: number): string | undefined {
  if (antes > 0 && ahora === 0) {
    return 'Se acabó el tiempo. Nada se cierra: termina lo que quieras y corrige.';
  }
  const minuto = [1, 5, 10].find((m) => antes > m * 60 && ahora <= m * 60);
  if (minuto === undefined) return undefined;
  return minuto === 1 ? 'Queda 1 minuto.' : `Quedan ${String(minuto)} minutos.`;
}
