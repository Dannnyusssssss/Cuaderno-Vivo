// Estados que se dibujan en el simulador de memoria, a partir de un paso del
// motor. Lógica pura compartida por el dibujo del build y el de la isla, para
// que los dos codifiquen igual cada estado.

import {
  textoDeValor,
  type Bloque,
  type Marco,
  type Paso,
  type Valor,
  type Variable,
  type VariableReferencia,
} from '../engines/memoria.ts';

export type EstadoValor = 'nulo' | 'colgante' | 'normal';
export type EstadoBloque = 'vivo' | 'liberado' | 'fuga';

/**
 * ¿Es un puntero con dirección (no NULL)? Su valor se pinta en el color de los
 * punteros (data-puntero); el dibujo del build y el de la isla lo marcan igual.
 */
export function esPuntero(valor: Valor): boolean {
  return valor.tipo === 'puntero' && valor.dir !== null;
}

/** Estado de una variable o campo: NULL, puntero colgante o normal. */
export function estadoValor(paso: Paso, id: string, valor: Valor): EstadoValor {
  if (paso.avisos.some((a) => a.tipo === 'colgante' && a.objetivo === id)) return 'colgante';
  if (valor.tipo === 'puntero' && valor.dir === null) return 'nulo';
  return 'normal';
}

/**
 * Estado de una variable de la pila: las simples según su valor; una referencia
 * solo puede quedar colgante; un objeto no tiene estado propio (lo llevan sus campos).
 */
export function estadoVariable(paso: Paso, v: Variable): EstadoValor {
  if (v.forma === 'simple') return estadoValor(paso, v.id, v.valor);
  if (paso.avisos.some((a) => a.tipo === 'colgante' && a.objetivo === v.id)) return 'colgante';
  return 'normal';
}

/** «es xr», o «es xr (de main)» si la original vive en otro marco; «ya no nombra a nada» si ya no existe. */
export function textoDeReferencia(v: VariableReferencia, marco: Marco): string {
  if (v.de.id === '') return 'ya no nombra a nada';
  const mismoMarco = marco.variables.some((x) => x.id === v.de.id);
  return mismoMarco ? `es ${v.de.nombre}` : `es ${v.de.nombre} (de ${v.de.funcion})`;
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

// ---------------------------------------------------------------------------
// Recursión (DESIGN.md §5, «Estados del simulador de memoria», Recursión). Solo
// los marcos que se llamaron con línea de retorno: los escenarios sin recursión
// se dibujan igual que siempre.

/** Desde cuántos marcos se compactan en una línea los que esperan. */
export const MARCOS_PARA_COMPACTAR = 5;

/** El nombre que se dibuja: la etiqueta («factorial(3)») o el de la función. */
export function nombreDeMarco(marco: Marco): string {
  return marco.etiqueta ?? marco.funcion;
}

/** «vuelve a main · línea 9», o undefined si el marco no lo dice. */
export function textoRetorno(marco: Marco): string | undefined {
  return marco.retorno === undefined
    ? undefined
    : `vuelve a ${marco.retorno.funcion} · línea ${String(marco.retorno.linea)}`;
}

/** ¿Es el marco de la llamada en curso (el de arriba, en una recursión)? */
export function marcoEnCurso(paso: Paso, indice: number): boolean {
  const marco = paso.pila[indice];
  return marco?.retorno !== undefined && indice === paso.pila.length - 1;
}

/** ¿Se dibuja en una línea? Los que esperan, desde 5 marcos (ni main ni el de arriba). */
export function marcoCompacto(paso: Paso, indice: number): boolean {
  const marco = paso.pila[indice];
  return (
    marco?.retorno !== undefined &&
    paso.pila.length >= MARCOS_PARA_COMPACTAR &&
    indice > 0 &&
    indice < paso.pila.length - 1
  );
}

/** «factorial(5) · n = 5 · vuelve a factorial(6) · línea 5». */
export function textoMarcoCompacto(marco: Marco): string {
  const variables = marco.variables
    .filter((v): v is Extract<Variable, { forma: 'simple' }> => v.forma === 'simple')
    .map((v) => `${v.nombre} = ${textoDeValor(v.valor)}`);
  const retorno = textoRetorno(marco);
  return [nombreDeMarco(marco), ...variables, ...(retorno === undefined ? [] : [retorno])].join(
    ' · ',
  );
}

/** «recibió 6 de factorial(3)» si el valor devuelto acaba de llegar a esta variable. */
export function textoRecibido(paso: Paso, id: string): string | undefined {
  return paso.recibido?.objetivo === id ? paso.recibido.texto : undefined;
}

/** Texto completo de los avisos del paso (para la lista y el lector de pantalla). */
export function textosDeAvisos(paso: Paso): string[] {
  return paso.avisos.map((a) => a.texto);
}

/**
 * Lo que dice el mensaje del simulador con el modo «Lápiz / Sin pista» hasta
 * pulsar «Ver pista». Aquí y no en la isla: el build reserva su alto.
 */
export const TEXTO_TAPADO =
  'Pista tapada: anota en tu papel qué cambia en este paso y pulsa «Ver pista» para comprobarlo.';
