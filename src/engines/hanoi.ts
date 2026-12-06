// Motor de las Torres de Hanói (DOMAIN.md §3, 1.2; DESIGN.md §5, «Torres de
// Hanói»): los 2ⁿ − 1 movimientos de hanoi(n, A, C, B) en orden, cada uno con
// las llamadas que siguen en la pila cuando ocurre, y el estado de los postes
// tras k movimientos.
//
// Lógica pura: sin DOM, sin azar, sin reloj. La entrada se valida aquí: fuera de
// 1..4 discos lanza ErrorHanoi antes de generar nada (4 discos: 15 movimientos).

export class ErrorHanoi extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorHanoi';
  }
}

/** Topes (decisión del usuario, Hito 4). */
export const TOPES_HANOI = { discosMin: 1, discosMax: 4, pasos: 200 } as const;

export const POSTES = ['A', 'B', 'C'] as const;
export type Poste = (typeof POSTES)[number];

export const NOMBRE_POSTE: Readonly<Record<Poste, string>> = {
  A: 'origen',
  B: 'auxiliar',
  C: 'destino',
};

export interface Movimiento {
  readonly disco: number;
  readonly desde: Poste;
  readonly hasta: Poste;
  /** Las llamadas en la pila cuando ocurre, de la primera a la que mueve. */
  readonly pila: readonly string[];
}

export interface Hanoi {
  readonly discos: number;
  readonly movimientos: readonly Movimiento[];
}

const llamada = (n: number, o: Poste, d: Poste, a: Poste) =>
  `hanoi(${String(n)}, ${o}, ${d}, ${a})`;

/** Valida el número de discos (entero de 1 a 4) y genera todos los movimientos. */
export function torresDeHanoi(entrada: unknown): Hanoi {
  if (
    typeof entrada !== 'number' ||
    !Number.isSafeInteger(entrada) ||
    entrada < TOPES_HANOI.discosMin ||
    entrada > TOPES_HANOI.discosMax
  ) {
    throw new ErrorHanoi(
      `Los discos van de ${String(TOPES_HANOI.discosMin)} a ${String(TOPES_HANOI.discosMax)}.`,
    );
  }
  const discos = entrada;
  const movimientos: Movimiento[] = [];
  const pila: string[] = [];
  const mover = (n: number, origen: Poste, destino: Poste, aux: Poste): void => {
    pila.push(llamada(n, origen, destino, aux));
    if (n === 1) {
      movimientos.push({ disco: 1, desde: origen, hasta: destino, pila: [...pila] });
    } else {
      mover(n - 1, origen, aux, destino);
      movimientos.push({ disco: n, desde: origen, hasta: destino, pila: [...pila] });
      mover(n - 1, aux, destino, origen);
    }
    pila.pop();
  };
  mover(discos, 'A', 'C', 'B');
  if (movimientos.length > TOPES_HANOI.pasos) throw new ErrorHanoi('Demasiados pasos.');
  return { discos, movimientos };
}

export interface EstadoHanoi {
  /** Movimientos hechos (0: el inicio). */
  readonly movimiento: number;
  readonly total: number;
  /** Discos de cada poste, de abajo arriba. */
  readonly postes: Readonly<Record<Poste, readonly number[]>>;
  readonly actual: Movimiento | undefined;
  readonly pila: readonly string[];
  readonly mensaje: string;
}

/** El estado tras `k` movimientos (se recorta a 0..total). Falla si un disco cayera sobre uno menor. */
export function estadoDeHanoi(h: Hanoi, kEntrada: number): EstadoHanoi {
  const total = h.movimientos.length;
  const k = Number.isSafeInteger(kEntrada) ? Math.min(Math.max(kEntrada, 0), total) : 0;
  const postes: Record<Poste, number[]> = {
    A: Array.from({ length: h.discos }, (_, i) => h.discos - i),
    B: [],
    C: [],
  };
  for (const m of h.movimientos.slice(0, k)) {
    const disco = postes[m.desde].pop();
    const debajo = postes[m.hasta].at(-1);
    if (disco !== m.disco || (debajo !== undefined && debajo < disco)) {
      throw new ErrorHanoi('Movimiento imposible.');
    }
    postes[m.hasta].push(disco);
  }
  const actual = k > 0 ? h.movimientos[k - 1] : undefined;
  return {
    movimiento: k,
    total,
    postes,
    actual,
    pila: actual?.pila ?? [llamada(h.discos, 'A', 'C', 'B')],
    mensaje:
      actual === undefined
        ? `Al empezar: los ${String(h.discos)} discos en A, el más grande abajo. Hay que llevarlos a C sin poner nunca uno grande sobre uno chico.`
        : `Mueve el disco ${String(actual.disco)} de ${actual.desde} a ${actual.hasta}.${k === total ? ` Listo: ${String(total)} movimientos, 2${superindice(h.discos)} − 1.` : ''}`,
  };
}

const SUPER = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'] as const;
/** «³» para 3 (solo un dígito: los discos van de 1 a 4). */
export function superindice(n: number): string {
  return SUPER[n] ?? String(n);
}

/** Texto equivalente del tablero (de abajo arriba). */
export function descripcionDeHanoi(e: EstadoHanoi): string {
  return POSTES.map((p) => `${p}: ${e.postes[p].length === 0 ? 'vacío' : e.postes[p].join(', ')}`)
    .join('; ')
    .concat(' (de abajo arriba).');
}
