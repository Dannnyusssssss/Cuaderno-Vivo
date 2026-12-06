// Pausas de predicción del simulador de memoria (PRIMM, Hito 3.3 A2): su
// validación (en el build, desde SimuladorMemoria.astro, y en los tests) y la
// regla pura de cuándo salta una pausa (la usa la isla). Lista blanca y topes:
// una pausa mal escrita detiene el build.

import type { PausaPrediccion, TramoRelleno } from '../engines/escenarios/index.ts';

/** Pausas por variante: o ninguna, o de 2 a 3. */
export const PAUSAS_MIN = 2;
export const PAUSAS_MAX = 3;
export const PREGUNTA_MAX = 140;
export const OPCION_MAX = 120;
export const PORQUE_MAX = 240;

/**
 * Texto corriente y la sintaxis de C++ que se cita (*p, ->, delete[], ~Arreglo,
 * !=): sin comillas ni «<», que no hacen falta. Se pinta siempre como texto.
 */
const TEXTO_PERMITIDO =
  /^[\p{L}\p{N}¿¡*~-][\p{L}\p{N} ,.;:()¿?¡!*=>&[\]+/_~-]*[\p{L}\p{N}.?!)\]]$/u;

export interface ContextoPausas {
  /** Primera y última línea del código que muestra la variante. */
  readonly desde: number;
  readonly hasta: number;
  /** Tramos de relleno: una pausa no puede caer en código colapsado. */
  readonly relleno?: readonly TramoRelleno[] | undefined;
  /** Línea de cada paso generado con los datos por defecto. */
  readonly lineasDePasos: readonly number[];
}

function textoValido(valor: unknown, maximo: number): valor is string {
  return typeof valor === 'string' && valor.length <= maximo && TEXTO_PERMITIDO.test(valor);
}

/** Comprueba las pausas de una variante; lanza un Error que nombra la variante. */
export function validarPausas(
  pausas: readonly PausaPrediccion[] | undefined,
  contexto: ContextoPausas,
  nombre: string,
): void {
  if (pausas === undefined) return;
  const falla = (motivo: string): never => {
    throw new Error(`${nombre}: pausa inválida: ${motivo}.`);
  };
  const crudo: unknown = pausas;
  if (!Array.isArray(crudo)) falla('no es una lista');
  if (pausas.length < PAUSAS_MIN || pausas.length > PAUSAS_MAX) {
    falla(`debe haber de ${String(PAUSAS_MIN)} a ${String(PAUSAS_MAX)} pausas`);
  }
  let anterior = contexto.desde - 1;
  for (const p of pausas as readonly unknown[]) {
    if (typeof p !== 'object' || p === null) return falla('una pausa no es un objeto');
    // Como unknown: el dato puede venir mal escrito aunque el tipo diga otra cosa.
    const { linea, pregunta, opciones, correcta } = p as Record<string, unknown>;
    if (typeof linea !== 'number' || !Number.isInteger(linea)) return falla('línea no entera');
    const donde = `línea ${String(linea)}`;
    if (linea < contexto.desde || linea > contexto.hasta) falla(`${donde}: fuera del código`);
    if (linea <= anterior) falla(`${donde}: las pausas van en orden y sin repetir línea`);
    anterior = linea;
    if (contexto.relleno?.some((t) => linea >= t.desde && linea <= t.hasta) === true) {
      falla(`${donde}: cae en un tramo de relleno`);
    }
    const primerPaso = contexto.lineasDePasos.indexOf(linea);
    if (primerPaso === -1) falla(`${donde}: ningún paso pasa por ahí`);
    // Una pausa sale al avanzar desde el paso anterior: en el primer paso, nunca.
    if (primerPaso === 0) falla(`${donde}: es el primer paso y la pausa nunca saldría`);
    if (!textoValido(pregunta, PREGUNTA_MAX) || !pregunta.endsWith('?')) {
      falla(
        `${donde}: la pregunta no es válida (texto permitido, hasta ${String(PREGUNTA_MAX)} caracteres, termina en «?»)`,
      );
    }
    if (!Array.isArray(opciones) || opciones.length !== 3) {
      return falla(`${donde}: debe tener exactamente 3 opciones`);
    }
    const vistas = new Set<string>();
    for (const o of opciones as readonly unknown[]) {
      const { texto, porque } = (o ?? {}) as { texto?: unknown; porque?: unknown };
      if (!textoValido(texto, OPCION_MAX)) falla(`${donde}: una opción no es válida`);
      if (!textoValido(porque, PORQUE_MAX)) falla(`${donde}: el porqué de una opción no es válido`);
      const clave = String(texto).toLocaleLowerCase('es');
      if (vistas.has(clave)) falla(`${donde}: hay opciones repetidas`);
      vistas.add(clave);
    }
    if (correcta !== 0 && correcta !== 1 && correcta !== 2) {
      falla(`${donde}: la correcta debe ser 0, 1 o 2`);
    }
  }
}

/**
 * ¿Hay que preguntar antes de ir al paso `destino`? Solo al avanzar de a un paso
 * (Siguiente, →, Reproducir; nunca al saltar con la barra), solo en el primer
 * paso de la línea de una pausa y solo si esa pausa no salió ya en esta pasada.
 */
export function pausaAntesDe(
  lineasDePasos: readonly number[],
  actual: number,
  destino: number,
  pausas: readonly PausaPrediccion[] | undefined,
  yaVistas: ReadonlySet<number>,
): PausaPrediccion | undefined {
  if (pausas === undefined || destino !== actual + 1) return undefined;
  const linea = lineasDePasos[destino];
  if (linea === undefined || lineasDePasos.indexOf(linea) !== destino) return undefined;
  if (yaVistas.has(linea)) return undefined;
  return pausas.find((p) => p.linea === linea);
}

/** Modos de recorrido del simulador (DESIGN.md §5, «Cómo recorrerlo»). */
export const MODOS_RECORRIDO = ['guiado', 'practicar', 'continuo'] as const;
export type ModoRecorrido = (typeof MODOS_RECORRIDO)[number];
/** El modo al empezar (no se guarda la elección). */
export const MODO_INICIAL: ModoRecorrido = 'guiado';

export function esModoRecorrido(valor: unknown): valor is ModoRecorrido {
  return typeof valor === 'string' && (MODOS_RECORRIDO as readonly string[]).includes(valor);
}

/**
 * Modo Guiado: la pregunta clave del paso `actual`, con la respuesta a la vista.
 * Sale en el primer paso de la línea de una pausa, llegue como llegue (Siguiente,
 * Anterior, la barra o Reproducir), y no frena nada.
 */
export function pausaGuiada(
  lineasDePasos: readonly number[],
  actual: number,
  pausas: readonly PausaPrediccion[] | undefined,
): PausaPrediccion | undefined {
  if (pausas === undefined) return undefined;
  const linea = lineasDePasos[actual];
  if (linea === undefined || lineasDePasos.indexOf(linea) !== actual) return undefined;
  return pausas.find((p) => p.linea === linea);
}

/*
 * Textos de la nota del modo Guiado. Los usan el build (que reserva el alto con
 * una copia invisible de cada nota) y la isla (que escribe la nota a la vista):
 * al ser los mismos, la nota nunca cambia de alto y no mueve nada.
 */

/** «Pregunta clave · Línea 43». */
export function etiquetaGuia(pausa: PausaPrediccion): string {
  return `Pregunta clave · Línea ${String(pausa.linea)}`;
}

/** «✓ La respuesta. Su porqué». */
export function respuestaGuia(pausa: PausaPrediccion): string {
  const correcta = pausa.opciones[pausa.correcta];
  return `✓ ${correcta.texto}. ${correcta.porque}`;
}

/** Etiqueta de la nota entre una pregunta y otra. */
export const ETIQUETA_ENTRE_PREGUNTAS = 'Preguntas clave';

/** «Salen con su respuesta al llegar a las líneas 43, 49 y 53.» */
export function textoEntrePreguntas(pausas: readonly PausaPrediccion[]): string {
  const lineas = pausas.map((p) => String(p.linea));
  const lista =
    lineas.length <= 1
      ? `la línea ${lineas[0] ?? ''}`
      : `las líneas ${lineas.slice(0, -1).join(', ')} y ${lineas.at(-1) ?? ''}`;
  return `Salen con su respuesta al llegar a ${lista}.`;
}
