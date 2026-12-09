// Motores de ordenación por distribución y por radix (DOMAIN.md §3, 2.1;
// DESIGN.md §5, «Cubetas»), portados de los generadores del HTML «Ordenamientos
// a lápiz y papel» con los mismos pasos. Cada cubeta es una cola: entra por el
// final y sale por el frente. Cada paso trae el arreglo, las diez cubetas, la
// celda que se lee o se escribe, la cubeta de este paso y las variables.
//
// Lógica pura: sin DOM, sin azar, sin reloj. Fuera de los topes lanza
// ErrorCubetas antes de generar nada.

import { comprobarLista, en, plural, rango, type TopesLista } from './lista-numeros.ts';

export class ErrorCubetas extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorCubetas';
  }
}

export const ALGORITMOS_CUBETAS = ['distribucion', 'radix'] as const;
export type AlgoritmoCubetas = (typeof ALGORITMOS_CUBETAS)[number];

/** Topes del HTML original. */
export const TOPES_CUBETAS: Readonly<Record<AlgoritmoCubetas, TopesLista>> = {
  /** Hasta 12 números, cada uno de 0 a 9 (el valor es su cubeta). */
  distribucion: { min: 0, max: 9, maxCantidad: 12, minCantidad: 1 },
  /** Hasta 10 números enteros de 0 a 999. */
  radix: { min: 0, max: 999, maxCantidad: 10, minCantidad: 1 },
};

/** Cuántas cubetas (una por dígito). */
export const NUM_CUBETAS = 10;

/** Tope defensivo de pasos (radix con 10 números de 3 cifras no llega a 150). */
export const MAX_PASOS_CUBETAS = 500;

export const LINEAS_CUBETAS = {
  distribucion: [
    'head',
    'new',
    'mk',
    'v',
    'enc',
    'pos',
    'fork',
    'wh',
    'deq',
    'posinc',
    'free2',
    'end',
  ],
  radix: ['head', 'mayor', 'mk', 'exp', 'd', 'enc', 'pos', 'wh', 'deq', 'posinc', 'free2', 'end'],
} as const satisfies Record<AlgoritmoCubetas, readonly string[]>;

export type LineaCubetas = (typeof LINEAS_CUBETAS)[AlgoritmoCubetas][number];

export const EJEMPLOS_CUBETAS: Readonly<
  Record<
    AlgoritmoCubetas,
    readonly { readonly nombre: string; readonly valores: readonly number[] }[]
  >
> = {
  distribucion: [
    { nombre: 'Ejemplo de clase', valores: [7, 3, 9, 0, 5, 3, 8, 1, 9, 2] },
    { nombre: 'Repetidos', valores: [4, 2, 2, 8, 3, 3, 1] },
    { nombre: 'Pocos valores', valores: [1, 0, 1, 0, 2, 2, 0] },
  ],
  radix: [
    { nombre: 'Ejemplo de clase', valores: [170, 45, 75, 90, 802, 24, 2, 66] },
    { nombre: 'Tres dígitos', valores: [329, 457, 657, 839, 436, 720, 355] },
    { nombre: 'Un solo dígito', valores: [5, 3, 8, 1, 9, 2] },
  ],
};

export interface PasoCubetas {
  readonly arreglo: readonly number[];
  readonly linea: LineaCubetas;
  readonly mensaje: string;
  /** Las diez colas, cada una del frente al final. */
  readonly cubetas: readonly (readonly number[])[];
  /** La celda del arreglo que se lee o se escribe en este paso. */
  readonly actual: number | null;
  /** La cubeta que interviene en este paso. */
  readonly cubeta: number | null;
  /** Celdas ya reescritas al recoger. */
  readonly escritas: readonly number[];
  readonly fijos: readonly number[];
  readonly variables: Readonly<Record<string, number>>;
}

type Extra = Partial<Omit<PasoCubetas, 'arreglo' | 'linea' | 'mensaje' | 'cubetas'>>;

function grabador(valores: readonly number[]) {
  const a = [...valores];
  const colas: number[][] = Array.from({ length: NUM_CUBETAS }, () => []);
  const pasos: PasoCubetas[] = [];
  const paso = (linea: LineaCubetas, mensaje: string, extra: Extra = {}): void => {
    if (pasos.length >= MAX_PASOS_CUBETAS) throw new ErrorCubetas('Demasiados pasos.');
    pasos.push({
      arreglo: [...a],
      linea,
      mensaje,
      cubetas: colas.map((c) => [...c]),
      actual: null,
      cubeta: null,
      escritas: [],
      fijos: [],
      variables: {},
      ...extra,
      ...(extra.escritas ? { escritas: [...extra.escritas] } : {}),
      ...(extra.fijos ? { fijos: [...extra.fijos] } : {}),
      ...(extra.variables ? { variables: { ...extra.variables } } : {}),
    });
  };
  return { a, colas, pasos, paso };
}

type Grabador = ReturnType<typeof grabador>;

/** Encolar al final de la cubeta k (las diez colas siempre existen: si no, falla). */
const encolar = (colas: number[][], k: number, v: number): void => {
  en(colas, k).push(v);
};

function distribucion(g: Grabador): void {
  const { a, colas, paso } = g;
  const n = a.length;
  paso(
    'head',
    `Tenemos ${String(n)} números entre 0 y 9. Los repartiremos en 10 cajas (colas) numeradas del 0 al 9.`,
  );
  paso('new', 'new Cola*[10]: se reserva un arreglo de 10 punteros, uno por cubeta.');
  paso('mk', '*(cubetas + k) = new Cola(): cada casilla pasa a apuntar a una cola nueva y vacía.');
  for (let i = 0; i < n; i++) {
    const v = en(a, i);
    paso('v', `i = ${String(i)}: v = a[${String(i)}] = ${String(v)}.`, {
      actual: i,
      variables: { i, v },
    });
    encolar(colas, v, v);
    paso(
      'enc',
      `cubetas[${String(v)}]->encolar(${String(v)}): el ${String(v)} entra por el final de la cola de la cubeta ${String(v)}. (El número de la cubeta es el mismo valor.)`,
      { actual: i, cubeta: v, variables: { i, v } },
    );
  }
  recoger(g, {}, 'Ahora recorremos las cubetas en orden, de la 0 a la 9, y vaciamos cada una.');
  paso(
    'free2',
    'Liberamos memoria: delete a cada cola (new → delete) y delete[] al arreglo de punteros (new[] → delete[]).',
    { escritas: rango(0, n) },
  );
  paso('end', '¡Ordenado! No hubo ni una comparación entre elementos: solo repartir y recoger.', {
    escritas: rango(0, n),
    fijos: rango(0, n),
  });
}

/**
 * Recoger de la cubeta 0 a la 9, cada una desde su frente, reescribiendo el
 * arreglo. `vars` son las variables que se mantienen (exp en radix);
 * `anuncio`, el paso extra que la distribución da antes de recorrer.
 */
function recoger(g: Grabador, vars: Readonly<Record<string, number>>, anuncio?: string): void {
  const { a, colas, paso } = g;
  let pos = 0;
  paso(
    'pos',
    anuncio === undefined
      ? 'pos = 0. Recogemos de la cubeta 0 a la 9, en ese orden, y reescribimos el arreglo.'
      : 'pos = 0: pos es el cursor donde vamos a escribir de nuevo en el arreglo.',
    { variables: { ...vars, pos: 0 } },
  );
  if (anuncio !== undefined) paso('fork', anuncio, { variables: { ...vars, pos: 0 } });
  for (let k = 0; k < NUM_CUBETAS; k++) {
    const cola = en(colas, k);
    if (cola.length === 0) continue;
    paso(
      'wh',
      anuncio === undefined
        ? `Cubeta ${String(k)}: no está vacía (${plural(cola.length, 'elemento', 'elementos')}). Salen por el frente.`
        : `Cubeta ${String(k)}: ¿está vacía? No, tiene ${String(cola.length)}. Sacamos por el frente (el primero que entró, primero que sale).`,
      { cubeta: k, variables: { ...vars, k, pos } },
    );
    while (cola.length > 0) {
      const x = en(cola, 0);
      cola.shift();
      a[pos] = x;
      paso(
        'deq',
        anuncio === undefined
          ? `a[${String(pos)}] = cubetas[${String(k)}]->desencolar(): sale el ${String(x)} → posición ${String(pos)}.`
          : `a[${String(pos)}] = cubetas[${String(k)}]->desencolar(): sale el ${String(x)} y se escribe en la posición ${String(pos)}.`,
        { cubeta: k, escritas: rango(0, pos + 1), actual: pos, variables: { ...vars, k, pos } },
      );
      pos++;
      paso('posinc', `pos++ → pos = ${String(pos)}.`, {
        cubeta: k,
        escritas: rango(0, pos),
        variables: { ...vars, k, pos },
      });
    }
  }
}

const NOMBRE_DIGITO: Readonly<Record<number, string>> = {
  1: 'unidades',
  10: 'decenas',
  100: 'centenas',
};

function radix(g: Grabador): void {
  const { a, colas, paso } = g;
  const n = a.length;
  const mayor = Math.max(0, ...a);
  const cifras = String(mayor).length;
  paso(
    'head',
    `Tenemos ${String(n)} números. Los ordenaremos dígito por dígito, empezando por las unidades.`,
  );
  paso(
    'mayor',
    mayor === 0
      ? 'mayor = 0. Todos son 0: no hace falta ninguna pasada.'
      : `mayor = ${String(mayor)}. Tiene ${plural(cifras, 'dígito', 'dígitos')}, así que habrá ${plural(cifras, 'pasada', 'pasadas')}.`,
    { variables: { mayor } },
  );
  paso('mk', 'Se crean 10 colas, una por cada dígito posible (0 al 9).', { variables: { mayor } });
  let pasada = 0;
  let exp = 1;
  for (exp = 1; Math.floor(mayor / exp) > 0; exp *= 10) {
    pasada++;
    const nombre = NOMBRE_DIGITO[exp] ?? `dígito ${String(String(exp).length)}`;
    paso(
      'exp',
      `exp = ${String(exp)} → pasada ${String(pasada)}: miramos las ${nombre}. (mayor / exp = ${String(Math.floor(mayor / exp))} > 0, seguimos.)`,
      { variables: { mayor, exp } },
    );
    for (let i = 0; i < n; i++) {
      const v = en(a, i);
      const cociente = Math.floor(v / exp);
      const d = cociente % 10;
      paso(
        'd',
        `d = (a[${String(i)}] / ${String(exp)}) % 10 = (${String(v)} / ${String(exp)}) % 10 = ${String(cociente)} % 10 = ${String(d)}`,
        { actual: i, variables: { exp, i, d } },
      );
      encolar(colas, d, v);
      paso(
        'enc',
        `cubetas[${String(d)}]->encolar(${String(v)}): el ${String(v)} va a la cubeta ${String(d)}.`,
        {
          actual: i,
          cubeta: d,
          variables: { exp, i, d },
        },
      );
    }
    recoger(g, { exp });
  }
  paso(
    'exp',
    `exp = ${String(exp)}: mayor / exp = ${String(Math.floor(mayor / exp))}, ya no es > 0. Se acabaron los dígitos y termina el for.`,
    { variables: { mayor, exp } },
  );
  paso('free2', 'Liberamos las 10 colas con delete.', { escritas: rango(0, n) });
  paso(
    'end',
    '¡Ordenado! Cada pasada fue estable, y por eso la última (la del dígito mayor) deja todo en orden.',
    { escritas: rango(0, n), fijos: rango(0, n) },
  );
}

/** Comprueba la entrada y genera todos los pasos. */
export function pasosCubetas(algoritmo: AlgoritmoCubetas, entrada: unknown): PasoCubetas[] {
  if (!ALGORITMOS_CUBETAS.includes(algoritmo)) throw new ErrorCubetas('Algoritmo desconocido.');
  const valores = comprobarLista(entrada, TOPES_CUBETAS[algoritmo], (m) => new ErrorCubetas(m));
  const g = grabador(valores);
  if (algoritmo === 'distribucion') distribucion(g);
  else radix(g);
  return g.pasos;
}
