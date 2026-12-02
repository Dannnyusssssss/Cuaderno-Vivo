// Notación de punteros que ve el lector: `*(a + i)` (la del código que se
// compila) o `a[i]` (generada en el build por src/lib/notacion-cpp.ts). La
// clave guardada vale para todo el sitio; la isla del bloque de código
// (src/islands/bloque-codigo.ts) solo la aplica.

import type { DefinicionClave } from './storage.ts';
import { unoDe } from './validation.ts';

export const NOTACIONES = ['punteros', 'corchetes'] as const;
export type Notacion = (typeof NOTACIONES)[number];

/** Nombre visible de cada notación (es el propio código). */
export const NOMBRE_NOTACION: Readonly<Record<Notacion, string>> = {
  punteros: '*(a + i)',
  corchetes: 'a[i]',
};

/** Cómo se anuncia el cambio a un lector de pantalla. */
export const ANUNCIO_NOTACION: Readonly<Record<Notacion, string>> = {
  punteros: 'Código con notación de punteros.',
  corchetes: 'Código con notación de corchetes.',
};

/**
 * `cuaderno:v1:notacion`: la notación del código, igual en todo el sitio.
 * «punteros» es también lo que se ve sin JavaScript.
 */
export const CLAVE_NOTACION: DefinicionClave<Notacion> = {
  nombre: 'notacion',
  version: 1,
  validar: unoDe(NOTACIONES),
  porDefecto: 'punteros',
};

/** Carpeta de descargas, relativa a la base del sitio. */
export const CARPETA_DESCARGAS = 'descargas';

/**
 * Ruta interna de un archivo para descargar:
 * `descargas/<ejercicio>/<notacion>/<archivo>`. El ejercicio y el archivo ya
 * vienen validados por ejercicios-cpp.ts (lista blanca).
 */
export function rutaDescarga(ejercicio: string, notacion: Notacion, archivo: string): string {
  return `${CARPETA_DESCARGAS}/${ejercicio}/${notacion}/${archivo}`;
}
