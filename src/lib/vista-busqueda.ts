// Qué se dibuja en un paso de la tira de búsqueda (DESIGN.md §5, «Cubetas»: «la
// misma tira sirve para la búsqueda»; 2.3). Lógica pura compartida por el build
// (TiraBusqueda.astro, EscenaTira.astro) y la isla (islands/busqueda.ts), para
// que los dos codifiquen igual cada estado. Nada depende solo del color: la
// celda comparada lleva resaltador y contorno; las ya vistas y las de fuera del
// tramo, filete discontinuo; la encontrada, contorno grueso y «✓ encontrado»
// escrito debajo. La línea de variables cuenta las comparaciones.

import {
  EJEMPLOS_BUSQUEDA,
  TOPES_BUSQUEDA,
  type AlgoritmoBusqueda,
  type EstadoCelda,
  type PasoBusqueda,
} from '../engines/busqueda.ts';
import { validarEnteroConSigno, validarListaEnteros } from './validation.ts';
import { textoVariables } from './vista-ordenacion.ts';

/** Los estados de la celda en el CSS de la tira (styles/ordenacion.css). */
export type EstadoCeldaTira = 'normal' | 'lee' | 'hecha' | 'encontrado';

export interface CeldaTira {
  readonly valor: number;
  readonly estado: EstadoCeldaTira;
  /**
   * Lo que va escrito debajo, un renglón por elemento: «↑ i»; «↑» y «izq/med»;
   * «✓» y «encontrado»; o nada. Los renglones son cortos para que, a 320 px, la
   * marca de una celda no pise la de su vecina.
   */
  readonly marca: readonly string[];
}

export interface VistaBusqueda {
  readonly celdas: readonly CeldaTira[];
  /** «izq = 0 · der = 6 · med = 3 · x = 23 · comparaciones = 1». */
  readonly variables: string;
  /** Texto de la tira para el lector de pantalla. */
  readonly descripcion: string;
}

/** Los marcadores de cada algoritmo, en el orden en que se escriben si coinciden. */
export const MARCADORES: Readonly<Record<AlgoritmoBusqueda, readonly string[]>> = {
  secuencial: ['i'],
  binaria: ['izq', 'med', 'der'],
};

export const LEYENDA_BUSQUEDA: Readonly<Record<AlgoritmoBusqueda, readonly string[]>> = {
  secuencial: [
    'celda con resaltador: la que se compara con x',
    'celda discontinua: ya vista',
    'contorno grueso y «✓ encontrado»: la encontrada',
  ],
  binaria: [
    'celda con resaltador: la del medio (med), la que se compara con x',
    'celda discontinua: fuera del tramo, ya descartada',
    'contorno grueso y «✓ encontrado»: la encontrada',
    'busca en una copia ordenada de tus datos',
  ],
};

export interface EjemploTira {
  readonly nombre: string;
  readonly valores: readonly number[];
  readonly buscado: number;
}

/**
 * Pastillas de «Ejemplos:». La primera es el ejemplo de clase del motor; «No
 * está» termina en return -1; «14 números» llena la tira con el tope y los
 * extremos (−999 y 999); «Desordenada» hace que la binaria avise que ordena una copia.
 */
export const EJEMPLOS_TIRA: Readonly<Record<AlgoritmoBusqueda, readonly EjemploTira[]>> = {
  secuencial: [
    { nombre: 'Ejemplo de clase', ...EJEMPLOS_BUSQUEDA.secuencial },
    { nombre: 'No está', valores: [4, 9, 2, 7, 1], buscado: 5 },
    {
      nombre: '14 números',
      valores: [-999, 512, -40, 7, 999, -999, 0, 63, -512, 88, 3, -7, 250, 41],
      buscado: 41,
    },
  ],
  binaria: [
    { nombre: 'Ejemplo de clase', ...EJEMPLOS_BUSQUEDA.binaria },
    { nombre: 'No está', valores: [2, 5, 8, 12, 16, 23, 38], buscado: 10 },
    { nombre: 'Desordenada', valores: [38, 2, 23, 5, 16, 8, 12], buscado: 5 },
    {
      nombre: '14 números',
      valores: [-999, -999, -512, -40, -7, 0, 3, 7, 41, 63, 88, 250, 512, 999],
      buscado: -999,
    },
  ],
};

/** ¿Está ordenada de menor a mayor? (la binaria avisa si no lo estaba). */
export const estaOrdenada = (valores: readonly number[]): boolean =>
  valores.every((v, k) => k === 0 || (valores[k - 1] ?? v) <= v);

export const AVISO_COPIA_ORDENADA =
  'Tus datos no estaban ordenados: la binaria busca en una copia ordenada.';

export interface DatosBusqueda {
  readonly valores: readonly number[];
  readonly x: number;
}

/** Qué campo de «Tus datos» falló: es el que la isla marca con aria-invalid. */
export type CampoBusqueda = 'lista' | 'buscada';

export type ResultadoDatosBusqueda =
  | { readonly ok: true; readonly valor: DatosBusqueda }
  | { readonly ok: false; readonly error: string; readonly campo: CampoBusqueda };

/**
 * Valida los dos campos en el orden en que se ven: la lista (TOPES_BUSQUEDA) y el
 * número que se busca. Devuelve el primer error y de qué campo es.
 */
export function validarDatosBusqueda(lista: unknown, buscado: unknown): ResultadoDatosBusqueda {
  const valores = validarListaEnteros(lista, TOPES_BUSQUEDA);
  if (!valores.ok) return { ok: false, error: valores.error, campo: 'lista' };
  const x = validarEnteroConSigno(buscado, TOPES_BUSQUEDA.min, TOPES_BUSQUEDA.max);
  if (!x.ok) return { ok: false, error: `Buscar x: ${x.error}`, campo: 'buscada' };
  return { ok: true, valor: { valores: valores.valor, x: x.valor } };
}

const ESTADO: Readonly<Record<EstadoCelda, EstadoCeldaTira>> = {
  normal: 'normal',
  compara: 'lee',
  visto: 'hecha',
  fuera: 'hecha',
  encontrado: 'encontrado',
};

/** La marca de la celda k: los marcadores que caen en ella, o «✓ encontrado». */
function marcaDe(alg: AlgoritmoBusqueda, paso: PasoBusqueda, k: number, hay: boolean): string[] {
  // Con acierto solo se escribe «✓ encontrado»: es ancho y pisaría la marca de al lado.
  if (hay) return paso.estados[k] === 'encontrado' ? ['✓', 'encontrado'] : [];
  const aqui = MARCADORES[alg].filter((nombre) => paso.marcas[nombre] === k);
  if (aqui.length === 0) return [];
  // «↑ i» cabe en una celda; «↑ izq/med» va en dos renglones (la flecha encima).
  return alg === 'secuencial' ? [`↑ ${aqui.join('/')}`] : ['↑', aqui.join('/')];
}

/** Lo que se dibuja en un paso de la búsqueda. `x` es el número que se busca. */
export function vistaBusqueda(
  alg: AlgoritmoBusqueda,
  paso: PasoBusqueda,
  x: number,
): VistaBusqueda {
  const hay = paso.estados.includes('encontrado');
  const celdas = paso.arreglo.map((valor, k) => ({
    valor,
    estado: ESTADO[paso.estados[k] ?? 'normal'],
    marca: marcaDe(alg, paso, k, hay),
  }));
  const variables: Record<string, number> = {};
  for (const nombre of alg === 'secuencial' ? ['i'] : ['izq', 'der', 'med']) {
    const pos = paso.marcas[nombre];
    if (pos !== undefined) variables[nombre] = pos;
  }
  variables['x'] = x;
  variables['comparaciones'] = paso.comparaciones;

  const marcas = MARCADORES[alg]
    .filter((nombre) => paso.marcas[nombre] !== undefined)
    .map((nombre) => `${nombre} en la posición ${String(paso.marcas[nombre])}`);
  const encontrada = paso.estados.indexOf('encontrado');
  const partes = [
    `Arreglo de ${String(paso.arreglo.length)} ${paso.arreglo.length === 1 ? 'número' : 'números'}: ${paso.arreglo.join(', ')}.`,
  ];
  if (encontrada !== -1) partes.push(`Encontrado en la posición ${String(encontrada)}.`);
  else if (marcas.length > 0) partes.push(`Marcas: ${marcas.join(', ')}.`);
  return { celdas, variables: textoVariables(variables), descripcion: partes.join(' ') };
}
