// Modos de lectura de una unidad (Completo, Esencial, Repaso rápido): la clave
// guardada y la elección de la sección que se conserva al cambiar de modo.
// Lógica pura, probada aparte; la isla (src/islands/modos.ts) solo la aplica.

import type { DefinicionClave } from './storage.ts';
import { unoDe } from './validation.ts';

export const MODOS = ['completo', 'esencial', 'repaso'] as const;
export type Modo = (typeof MODOS)[number];

/** Nombre visible de cada modo. */
export const NOMBRE_MODO: Readonly<Record<Modo, string>> = {
  completo: 'Completo',
  esencial: 'Esencial',
  repaso: 'Repaso rápido',
};

/**
 * Qué muestra cada modo, en una línea, bajo los botones (y en el aviso al
 * cambiar). Debe coincidir con los `data-modos` de PaginaUnidad.astro (test).
 */
export const DESCRIPCION_MODO: Readonly<Record<Modo, string>> = {
  completo: 'toda la unidad: la teoría entera, el papel, la práctica y las tarjetas.',
  esencial: 'la idea, lo básico de cada subtema y los errores típicos; sin práctica ni tarjetas.',
  repaso: 'la frase, lo que tienes que recordar, las tarjetas y el código núcleo; sin teoría.',
};

/**
 * `cuaderno:v1:modo`: el modo de lectura, igual para todas las unidades.
 * «completo» es también lo que se ve sin JavaScript.
 */
export const CLAVE_MODO: DefinicionClave<Modo> = {
  nombre: 'modo',
  version: 1,
  validar: unoDe(MODOS),
  porDefecto: 'completo',
};

/**
 * Hasta cuándo (ms desde el inicio de la navegación, `performance.now()`) espera
 * el cuerpo de la unidad a las fuentes cuando la página llega con un ancla;
 * pasado el tope se muestra igual. Se cuenta desde la navegación y no desde que
 * corre la isla, para que el LCP con ancla no pase de lo que ya era (3,1–3,5 s
 * con Slow 4G y CPU 4×). Mientras la isla espera, el respaldo CSS de 1,5 s queda
 * en pausa (`data-fuentes-espera` en PaginaUnidad.astro): decide solo la isla.
 */
export const TOPE_FUENTES_ANCLA_MS = 3500;

/**
 * Si el cuerpo debe esperar a las fuentes antes de mostrarse: solo al llegar con
 * un ancla (#1-3-2) y si el navegador tiene `document.fonts`. Por qué: con
 * `font-display: swap`, la llegada de cada fuente recoloca el texto de toda la
 * página; arriba no se nota, pero con un ancla mueve todo lo que queda encima y
 * Chrome lo cuenta como desplazamiento (CLS 0,35 medido). No se mira
 * `document.fonts.status` en este momento: antes del primer layout aún no se
 * pidió ninguna fuente y dice «loaded» aunque falten todas; tampoco basta
 * `document.fonts.ready`, que a veces es todavía la promesa ya resuelta (las
 * carreras del Hito 7 P9). Qué caras faltan se decide tras un fotograma
 * (carasPendientes) y se espera a cada una.
 */
export function esperarFuentes(hash: string, hayFuentes: boolean): boolean {
  return hash.length > 1 && hayFuentes;
}

/**
 * Las caras que siguen cargando: tras un fotograma con layout, el navegador ya
 * pidió todas las que usa el cuerpo (oculto con `visibility`, pero maquetado).
 * Las «unloaded» no se esperan: nadie las usa y su `loaded` no llegaría nunca.
 */
export function carasPendientes<T extends { readonly status: string }>(caras: Iterable<T>): T[] {
  return [...caras].filter((cara) => cara.status === 'loading');
}

/**
 * Cuántos ms faltan para el tope, contados desde `ahora` (`performance.now()`).
 * Nunca negativo; ante un valor raro (NaN, infinito), 0: se muestra ya.
 */
export function msHastaTope(ahora: number, tope: number = TOPE_FUENTES_ANCLA_MS): number {
  if (!Number.isFinite(ahora) || !Number.isFinite(tope)) return 0;
  return Math.max(0, Math.round(tope - ahora));
}

export interface Cabecera {
  readonly id: string;
  /** Distancia del borde superior de la cabecera al borde superior de la ventana (px). */
  readonly arriba: number;
}

/**
 * La sección donde está el lector: la última cabecera que ya pasó por encima de
 * la línea de lectura (`linea` px desde arriba). Si ninguna llegó todavía (el
 * lector está en el encabezado), null: no hace falta mover nada. Las cabeceras
 * vienen en el orden del documento.
 */
export function seccionDelLector(cabeceras: readonly Cabecera[], linea: number): string | null {
  if (!Number.isFinite(linea)) return null;
  let elegida: string | null = null;
  for (const c of cabeceras) {
    if (!Number.isFinite(c.arriba)) continue;
    if (c.arriba <= linea) elegida = c.id;
    else break;
  }
  return elegida;
}

/**
 * Tras cambiar de modo, a qué cabecera volver: la misma si sigue visible; si el
 * modo nuevo la oculta, la siguiente visible; si no hay, la anterior visible.
 */
export function cabeceraVisible(
  ids: readonly string[],
  visible: (id: string) => boolean,
  buscada: string,
): string | null {
  const i = ids.indexOf(buscada);
  if (i === -1) return null;
  for (let j = i; j < ids.length; j++) {
    const id = ids[j];
    if (id !== undefined && visible(id)) return id;
  }
  for (let j = i - 1; j >= 0; j--) {
    const id = ids[j];
    if (id !== undefined && visible(id)) return id;
  }
  return null;
}
