// Motores de búsqueda secuencial y binaria (DOMAIN.md §3, 2.3; DESIGN.md §5,
// «Tira del arreglo»), portados de los generadores del HTML «Ordenamientos a
// lápiz y papel» con los mismos pasos. Cada paso trae el estado de cada celda
// (vista, comparada, encontrada o fuera del tramo), los marcadores (i; izq, med
// y der), el mensaje, la línea de Busqueda.cpp que corre (LINEAS_BUSQUEDA; su
// número sale de src/lib/lineas-busqueda.ts) y las comparaciones hechas hasta
// ese paso.
//
// Lógica pura: sin DOM, sin azar, sin reloj. Fuera de los topes lanza
// ErrorBusqueda antes de generar nada.

import { comprobarEntero, comprobarLista, en, plural, type TopesLista } from './lista-numeros.ts';

export class ErrorBusqueda extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorBusqueda';
  }
}

export const ALGORITMOS_BUSQUEDA = ['secuencial', 'binaria'] as const;
export type AlgoritmoBusqueda = (typeof ALGORITMOS_BUSQUEDA)[number];

/**
 * Hasta 14 números como en el HTML original. El HTML no ponía tope al valor:
 * aquí, de −999 a 999 (también el que se busca), para que la entrada tenga borde.
 */
export const TOPES_BUSQUEDA: TopesLista = { min: -999, max: 999, maxCantidad: 14, minCantidad: 1 };

export const EJEMPLOS_BUSQUEDA: Readonly<
  Record<AlgoritmoBusqueda, { readonly valores: readonly number[]; readonly buscado: number }>
> = {
  secuencial: { valores: [4, 9, 2, 7, 1], buscado: 7 },
  binaria: { valores: [2, 5, 8, 12, 16, 23, 38], buscado: 23 },
};

/**
 * Nombres de las líneas de Busqueda.cpp que corren en cada paso, por método:
 * head (la cabecera de secuencial), ini (izq y der de binaria), cmp (la
 * comparación de secuencial), ret (el return de la posición), izq y der (la
 * mitad que se descarta) y fin (el return -1).
 */
export const LINEAS_BUSQUEDA = {
  secuencial: ['head', 'cmp', 'ret', 'fin'],
  binaria: ['ini', 'ret', 'izq', 'der', 'fin'],
} as const satisfies Record<AlgoritmoBusqueda, readonly string[]>;

export type LineaBusqueda = (typeof LINEAS_BUSQUEDA)[AlgoritmoBusqueda][number];

export type EstadoCelda = 'normal' | 'visto' | 'compara' | 'encontrado' | 'fuera';

export interface PasoBusqueda {
  readonly arreglo: readonly number[];
  readonly mensaje: string;
  /** El estado de cada celda, en orden. */
  readonly estados: readonly EstadoCelda[];
  /** Marcadores bajo las celdas: nombre → posición (pueden compartir celda). */
  readonly marcas: Readonly<Record<string, number>>;
  /** La línea de Busqueda.cpp que corre en este paso. */
  readonly linea: LineaBusqueda;
  /** Comparaciones con x hechas hasta este paso (incluido). */
  readonly comparaciones: number;
}

function secuencial(a: readonly number[], x: number): PasoBusqueda[] {
  const n = a.length;
  const pasos: PasoBusqueda[] = [];
  const estados = (vistos: number, celda: number, estado: EstadoCelda): EstadoCelda[] =>
    a.map((_, k) => (k === celda ? estado : k < vistos ? 'visto' : 'normal'));
  pasos.push({
    arreglo: [...a],
    mensaje: `Buscamos x = ${String(x)}. Empezamos en la posición 0.`,
    estados: estados(0, -1, 'normal'),
    marcas: {},
    linea: 'head',
    comparaciones: 0,
  });
  for (let i = 0; i < n; i++) {
    const v = en(a, i);
    const igual = v === x;
    pasos.push({
      arreglo: [...a],
      mensaje: `i = ${String(i)}: a[${String(i)}] = ${String(v)}. ¿${String(v)} == ${String(x)}? ${igual ? 'Sí' : 'No'}.`,
      estados: estados(i, i, 'compara'),
      marcas: { i },
      linea: 'cmp',
      comparaciones: i + 1,
    });
    if (igual) {
      pasos.push({
        arreglo: [...a],
        mensaje: `Encontrado: return ${String(i)}; Hizo ${plural(i + 1, 'comparación', 'comparaciones')}.`,
        estados: estados(i, i, 'encontrado'),
        marcas: { i },
        linea: 'ret',
        comparaciones: i + 1,
      });
      return pasos;
    }
  }
  pasos.push({
    arreglo: [...a],
    mensaje: `El ciclo terminó sin coincidencias: return -1; (no está). Hizo ${plural(n, 'comparación', 'comparaciones')}.`,
    estados: estados(n, -1, 'normal'),
    marcas: {},
    linea: 'fin',
    comparaciones: n,
  });
  return pasos;
}

function binaria(a: readonly number[], x: number): PasoBusqueda[] {
  const pasos: PasoBusqueda[] = [];
  let izq = 0;
  let der = a.length - 1;
  let comparaciones = 0;
  const paso = (
    linea: LineaBusqueda,
    med: number | null,
    acierto: boolean,
    mensaje: string,
  ): void => {
    const marcas: Record<string, number> = {};
    if (izq <= der) {
      marcas['izq'] = izq;
      marcas['der'] = der;
    }
    if (med !== null) marcas['med'] = med;
    pasos.push({
      arreglo: [...a],
      mensaje,
      estados: a.map((_, k) =>
        k === med ? (acierto ? 'encontrado' : 'compara') : k < izq || k > der ? 'fuera' : 'normal',
      ),
      marcas,
      linea,
      comparaciones,
    });
  };
  paso(
    'ini',
    null,
    false,
    `Buscamos x = ${String(x)}. Al inicio izq = 0 y der = ${String(a.length - 1)}: todo el arreglo.`,
  );
  while (izq <= der) {
    const med = Math.floor((izq + der) / 2);
    const v = en(a, med);
    comparaciones++;
    const calculo = `med = (${String(izq)} + ${String(der)}) / 2 = ${String(med)}, a[${String(med)}] = ${String(v)}`;
    if (v === x) {
      paso(
        'ret',
        med,
        true,
        `${calculo} == ${String(x)}. ¡Encontrado! return ${String(med)}; (${plural(comparaciones, 'comparación', 'comparaciones')}).`,
      );
      return pasos;
    }
    if (v < x) {
      paso(
        'izq',
        med,
        false,
        `${calculo} < ${String(x)}: x está a la derecha. izq = med + 1 = ${String(med + 1)}.`,
      );
      izq = med + 1;
    } else {
      paso(
        'der',
        med,
        false,
        `${calculo} > ${String(x)}: x está a la izquierda. der = med - 1 = ${String(med - 1)}.`,
      );
      der = med - 1;
    }
  }
  paso(
    'fin',
    null,
    false,
    `Ahora izq = ${String(izq)} > der = ${String(der)}: el tramo se vació. return -1; (no está).`,
  );
  return pasos;
}

/**
 * Comprueba la entrada y genera los pasos. La binaria ordena antes una copia
 * del arreglo (como el HTML: «se ordena solo»), porque solo funciona ordenado.
 */
export function pasosBusqueda(
  algoritmo: AlgoritmoBusqueda,
  entrada: unknown,
  buscado: unknown,
): PasoBusqueda[] {
  if (!ALGORITMOS_BUSQUEDA.includes(algoritmo)) throw new ErrorBusqueda('Algoritmo desconocido.');
  const error = (m: string) => new ErrorBusqueda(m);
  const valores = comprobarLista(entrada, TOPES_BUSQUEDA, error);
  const x = comprobarEntero(buscado, TOPES_BUSQUEDA.min, TOPES_BUSQUEDA.max, error);
  return algoritmo === 'binaria'
    ? binaria(
        [...valores].sort((p, q) => p - q),
        x,
      )
    : secuencial(valores, x);
}
