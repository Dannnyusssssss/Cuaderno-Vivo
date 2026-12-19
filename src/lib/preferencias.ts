// Preferencias que el sitio guarda en el navegador (por storage.ts, validadas al
// leer). Hoy solo una: «Reducir movimiento», que se suma a la del sistema.

import type { DefinicionClave } from './storage.ts';
import { unoDe } from './validation.ts';

export type Movimiento = 'auto' | 'reducido';

/** `cuaderno:v1:movimiento`: «auto» sigue al sistema; «reducido» quita el movimiento. */
export const CLAVE_MOVIMIENTO: DefinicionClave<Movimiento> = {
  nombre: 'movimiento',
  version: 1,
  validar: unoDe(['auto', 'reducido'] as const),
  porDefecto: 'auto',
};

/**
 * Aviso en `document` cuando el pie borra lo guardado: en la misma pestaña no hay
 * evento `storage`, y quien tenga datos a la vista tiene que volver a leerlos.
 */
export const EVENTO_DATOS_BORRADOS = 'cuaderno:datos-borrados';
