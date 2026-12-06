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
  repaso: 'la frase, lo que tienes que recordar y las tarjetas; sin teoría.',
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
