// Estados que se dibujan en el simulador de memoria, a partir de un paso del
// motor. Lógica pura compartida por el dibujo del build y el de la isla, para
// que los dos codifiquen igual cada estado.

import type { Bloque, Paso, Valor } from '../engines/memoria.ts';

export type EstadoValor = 'nulo' | 'colgante' | 'normal';
export type EstadoBloque = 'vivo' | 'liberado' | 'fuga';

/** Estado de una variable o campo: NULL, puntero colgante o normal. */
export function estadoValor(paso: Paso, id: string, valor: Valor): EstadoValor {
  if (paso.avisos.some((a) => a.tipo === 'colgante' && a.objetivo === id)) return 'colgante';
  if (valor.tipo === 'puntero' && valor.dir === null) return 'nulo';
  return 'normal';
}

export function estadoBloque(paso: Paso, bloque: Bloque): EstadoBloque {
  if (bloque.liberado) return 'liberado';
  if (paso.avisos.some((a) => a.tipo === 'fuga' && a.objetivo === bloque.id)) return 'fuga';
  return 'vivo';
}

/** Etiqueta corta de error junto a una variable («✗ colgante»), o undefined. */
export function textoAviso(paso: Paso, id: string): string | undefined {
  return paso.avisos.some((a) => a.tipo === 'colgante' && a.objetivo === id)
    ? '✗ colgante'
    : undefined;
}

/** Error de liberación sobre un bloque («✗ doble liberación»), o undefined. */
export function errorDeBloque(paso: Paso, id: string): string | undefined {
  const aviso = paso.avisos.find(
    (a) =>
      a.objetivo === id && (a.tipo === 'doble-liberacion' || a.tipo === 'liberacion-incorrecta'),
  );
  if (aviso === undefined) return undefined;
  return aviso.tipo === 'doble-liberacion' ? '✗ doble liberación' : '✗ delete que no corresponde';
}

/** Texto completo de los avisos del paso (para la lista y el lector de pantalla). */
export function textosDeAvisos(paso: Paso): string[] {
  return paso.avisos.map((a) => a.texto);
}
