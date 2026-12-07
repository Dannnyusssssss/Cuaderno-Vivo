// Estados que se dibujan en el simulador de memoria, a partir de un paso del
// motor. Lógica pura compartida por el dibujo del build y el de la isla, para
// que los dos codifiquen igual cada estado.

import {
  CAMPOS_DE_VISTA,
  textoDeValor,
  type Bloque,
  type CampoArreglo,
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
// Arreglo dentro de un objeto (DESIGN.md §5, «Estados del simulador de memoria»):
// celdas pegadas con su índice, marcadores en filas fijas, celdas fuera y notas.

/**
 * Las filas de marcadores que reserva la tira, en orden (tope; frente y fin):
 * salen de la vista, no de los marcadores del paso, así la tira no cambia de
 * alto cuando un marcador sale del arreglo (fin = -1).
 */
export function filasDeMarcas(campo: CampoArreglo): readonly string[] {
  return campo.vista === undefined
    ? []
    : CAMPOS_DE_VISTA[campo.vista].filter((nombre) => nombre !== 'cantidad');
}

/** Fila (1, 2…) de un marcador, o 0 si la vista no lo tiene. */
export function filaDeMarca(campo: CampoArreglo, nombre: string): number {
  return filasDeMarcas(campo).indexOf(nombre) + 1;
}

/** Nombre accesible de la tira: «datos, 5 celdas». */
export function rotuloDeArreglo(campo: CampoArreglo): string {
  const n = campo.celdas.length;
  return `${campo.nombre}, ${String(n)} ${n === 1 ? 'celda' : 'celdas'}`;
}

/** «✗ desbordamiento: tope + 1 = 5 y datos solo llega hasta [4].», o undefined. */
export function errorDeArreglo(paso: Paso, id: string): string | undefined {
  const aviso = paso.avisos.find((a) => a.tipo === 'desbordamiento' && a.objetivo === id);
  return aviso === undefined ? undefined : `✗ ${aviso.texto}`;
}

// ---------------------------------------------------------------------------
// Flechas de los punteros (las pinta la isla en un SVG encima del dibujo).

/** Una caja medida en el navegador, relativa al dibujo (px). */
export interface CajaFlecha {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly height: number;
}

/**
 * ¿Va la flecha de un bloque del heap a OTRO bloque del heap que está más arriba
 * (variante C)? Un bloque que se apunta a sí mismo no cuenta (su campo siempre
 * está por debajo de su propia cabecera).
 */
export function esHeapQueSube(
  origenEnBloque: boolean,
  destinoEsBloque: boolean,
  mismoBloque: boolean,
  arribaDestino: number,
  arribaOrigen: number,
): boolean {
  return origenEnBloque && destinoEsBloque && !mismoBloque && arribaDestino < arribaOrigen;
}

/** Cuánto pueden salir del dibujo las curvas de Heap a Heap que suben (px). */
export const MARGEN_FLECHA_FUERA = 12;

/**
 * El trazo («M… C…») de la flecha que sale por la derecha del valor `origen` y
 * llega a la cabecera de `destino`. Hacia un destino de arriba o de abajo (la
 * pila sobre el heap), la curva sale más cuanto más lejos va: las flechas largas
 * pasan por fuera de las cortas. **Variante C** (`heapQueSube`: de un bloque del
 * heap a otro que está más arriba, como `ant` o la vuelta de una circular): entra
 * en la cabecera 12 px más abajo y por un carril más afuera, sin pasar de
 * MARGEN_FLECHA_FUERA fuera del dibujo; así no se enreda con la `sig` que baja.
 */
export function trazoDeFlecha(
  origen: CajaFlecha,
  destino: CajaFlecha,
  anchoDibujo: number,
  heapQueSube: boolean,
): string {
  const x1 = origen.right + 4;
  const y1 = origen.top + origen.height / 2;
  const haciaLaDerecha = !heapQueSube && destino.left >= origen.right;
  const x2 = haciaLaDerecha ? destino.left : destino.right;
  let y2: number;
  let curva: number;
  if (heapQueSube) {
    y2 = destino.top + 26;
    // Un Bézier con los dos controles en x + curva llega hasta x + 0,75 · curva.
    const maxCurva = (anchoDibujo + MARGEN_FLECHA_FUERA - Math.max(x1, x2)) / 0.75;
    curva = Math.max(0, Math.min(40 + Math.min(Math.abs(y2 - y1) / 12, 24), maxCurva));
  } else {
    y2 = destino.top + Math.min(destino.height / 2, 14);
    curva = Math.max(
      Math.abs(x2 - x1) / 2,
      haciaLaDerecha ? 24 : 24 + Math.min(Math.abs(y2 - y1) / 12, 24),
    );
  }
  const c1 = x1 + curva;
  const c2 = haciaLaDerecha ? x2 - curva : x2 + curva;
  const f = (n: number) => n.toFixed(1);
  return `M${f(x1)},${f(y1)} C${f(c1)},${f(y1)} ${f(c2)},${f(y2)} ${f(x2)},${f(y2)}`;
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
