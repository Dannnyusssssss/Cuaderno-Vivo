// Motor de la ordenación externa por mezcla (DOMAIN.md §3, 2.2; DESIGN.md §5,
// «Cintas de mezcla»): mezcla directa y mezcla natural con tres archivos, F, F1
// y F2. Cada pasada reparte F en F1 y F2 y luego mezcla F1 y F2 de vuelta en F.
//
// Un archivo se lee como una cinta: de principio a fin, sin volver atrás. Cada
// paso trae las tres cintas enteras, partidas en sus tramos; una celda `null` es
// una celda por llenar (el archivo se abrió para escribir y todavía no llega
// ahí). Los tramos que se dibujan son los que el programa va a leer: en la mezcla
// natural, dos tramos seguidos que quedan en orden en la misma cinta se juntan en
// uno, igual que en el C++ (no hay nada en el archivo que los separe).
//
// Lógica pura: sin DOM, sin azar, sin reloj. Fuera de los topes lanza
// ErrorMezcla antes de generar nada.

import { comprobarLista, en, plural, type TopesLista } from './lista-numeros.ts';

export class ErrorMezcla extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorMezcla';
  }
}

export const ALGORITMOS_MEZCLA = ['directa', 'natural'] as const;
export type AlgoritmoMezcla = (typeof ALGORITMOS_MEZCLA)[number];

/** Hasta 8 números de 0 a 99: el tramo final de 8 celdas cabe a 320 px (maqueta A0). */
export const TOPES_MEZCLA: TopesLista = { min: 0, max: 99, maxCantidad: 8, minCantidad: 1 };

/** Tope defensivo de pasos (con 8 números no llega a 80). */
export const MAX_PASOS_MEZCLA = 400;

/** Las cintas en el orden de la escena: F1 y F2 arriba, F abajo. */
export const CINTAS = ['F1', 'F2', 'F'] as const;
export type Cinta = (typeof CINTAS)[number];

/**
 * Nombres de las líneas del código que corre en cada paso (el bloque vivo los
 * traduce a líneas del .cpp del ejercicio). `f1`/`f2`: se compara y F escribe el
 * de F1 / el de F2; `r1`/`r2`: se copia el resto del tramo de F1 / de F2.
 */
export const LINEAS_MEZCLA = {
  directa: ['head', 't', 'rep', 'par', 'f1', 'f2', 'r1', 'r2', 'dup', 'end'],
  natural: ['head', 'do', 'rep', 'par', 'f1', 'f2', 'r1', 'r2', 'cuenta', 'end'],
} as const satisfies Record<AlgoritmoMezcla, readonly string[]>;

export type LineaMezcla = (typeof LINEAS_MEZCLA)[AlgoritmoMezcla][number];

export const EJEMPLOS_MEZCLA: Readonly<
  Record<
    AlgoritmoMezcla,
    readonly { readonly nombre: string; readonly valores: readonly number[] }[]
  >
> = {
  directa: [
    { nombre: 'Ejemplo de la unidad', valores: [12, 5, 33, 7, 19, 2, 45, 8] },
    { nombre: 'Siete números', valores: [38, 27, 43, 3, 9, 82, 10] },
    { nombre: 'Ya ordenado', valores: [2, 5, 7, 8, 12, 19, 33, 45] },
  ],
  natural: [
    { nombre: 'Ejemplo de la unidad', valores: [12, 5, 33, 7, 19, 2, 45, 8] },
    { nombre: 'Tramos que se juntan', valores: [5, 1, 8, 6, 11, 9, 12] },
    { nombre: 'Ya ordenado', valores: [2, 5, 7, 8, 12, 19, 33, 45] },
  ],
};

/** Una cinta en un paso. */
export interface EstadoCinta {
  /** Los tramos de la cinta, cada uno con sus celdas; `null` = celda por llenar. */
  readonly tramos: readonly (readonly (number | null)[])[];
  /** Cuántas celdas ya se leyeron (desde el principio de la cinta). */
  readonly leidas: number;
  /** La celda que se lee en este paso (índice desde el principio de la cinta). */
  readonly lee: number | null;
  /** La celda que se escribe en este paso. */
  readonly escribe: number | null;
  /** El tramo que se está escribiendo. */
  readonly abierto: number | null;
}

export type FaseMezcla = 'inicio' | 'repartir' | 'mezclar' | 'fin';

export interface PasoMezcla {
  readonly linea: LineaMezcla;
  readonly mensaje: string;
  readonly fase: FaseMezcla;
  /** La pasada en curso (0 antes de la primera). */
  readonly pasada: number;
  /** Cuántas pasadas hace en total con esta entrada. */
  readonly pasadas: number;
  readonly cintas: Readonly<Record<Cinta, EstadoCinta>>;
  readonly variables: Readonly<Record<string, number>>;
}

/** Pasadas de la mezcla directa con n números: t = 1, 2, 4… mientras t < n. */
export function pasadasDirecta(n: number): number {
  let p = 0;
  for (let t = 1; t < n; t *= 2) p++;
  return p;
}

/** Corta una lista en tramos de `t` (el último puede ser más corto). */
export function tramosDe(lista: readonly number[], t: number): number[][] {
  if (!Number.isSafeInteger(t) || t < 1) throw new ErrorMezcla('El tamaño de tramo va desde 1.');
  const tramos: number[][] = [];
  for (let i = 0; i < lista.length; i += t) tramos.push(lista.slice(i, i + t));
  return tramos;
}

/** Los tramos que ya vienen ordenados: uno nuevo empieza donde un valor baja. */
export function tramosNaturales(lista: readonly number[]): number[][] {
  const tramos: number[][] = [];
  let actual: number[] = [];
  for (const v of lista) {
    const ultimo = actual.at(-1);
    if (ultimo !== undefined && v < ultimo) {
      tramos.push(actual);
      actual = [];
    }
    actual.push(v);
  }
  if (actual.length > 0) tramos.push(actual);
  return tramos;
}

const texto = (tramo: readonly number[]): string => tramo.join(' ');

/** Una cinta mientras corre el algoritmo. */
interface CintaViva {
  valores: (number | null)[];
  tamanos: number[];
  leidas: number;
  escritas: number;
}

interface Extra {
  readonly fase: FaseMezcla;
  readonly lee?: Partial<Record<Cinta, number>>;
  readonly escribe?: { readonly cinta: Cinta; readonly i: number };
  /** Tramo abierto cuando todavía no se escribe nada en él (anuncio del par). */
  readonly abierto?: { readonly cinta: Cinta; readonly tramo: number };
  readonly variables?: Readonly<Record<string, number>>;
}

/** El tramo que contiene la celda `i`. */
function tramoDe(tamanos: readonly number[], i: number): number {
  let fin = 0;
  for (let k = 0; k < tamanos.length; k++) {
    fin += en(tamanos, k);
    if (i < fin) return k;
  }
  throw new Error(`La celda ${String(i)} no está en ningún tramo.`);
}

function cortar(c: CintaViva): (number | null)[][] {
  const tramos: (number | null)[][] = [];
  let desde = 0;
  for (const t of c.tamanos) {
    tramos.push(c.valores.slice(desde, desde + t));
    desde += t;
  }
  if (desde !== c.valores.length) throw new Error('Los tramos no cubren la cinta.');
  return tramos;
}

function grabador(valores: readonly number[], tamanosF: readonly number[]) {
  const cintas: Record<Cinta, CintaViva> = {
    F1: { valores: [], tamanos: [], leidas: 0, escritas: 0 },
    F2: { valores: [], tamanos: [], leidas: 0, escritas: 0 },
    F: { valores: [...valores], tamanos: [...tamanosF], leidas: 0, escritas: valores.length },
  };
  const pasos: Omit<PasoMezcla, 'pasadas'>[] = [];
  let pasada = 0;

  const paso = (linea: LineaMezcla, mensaje: string, extra: Extra): void => {
    if (pasos.length >= MAX_PASOS_MEZCLA) throw new ErrorMezcla('Demasiados pasos.');
    const estado = (c: Cinta): EstadoCinta => {
      const cinta = cintas[c];
      const escribe = extra.escribe?.cinta === c ? extra.escribe.i : null;
      const abierto =
        escribe !== null
          ? tramoDe(cinta.tamanos, escribe)
          : extra.abierto?.cinta === c
            ? extra.abierto.tramo
            : null;
      return {
        tramos: cortar(cinta),
        leidas: cinta.leidas,
        lee: extra.lee?.[c] ?? null,
        escribe,
        abierto,
      };
    };
    pasos.push({
      linea,
      mensaje,
      fase: extra.fase,
      pasada,
      cintas: { F1: estado('F1'), F2: estado('F2'), F: estado('F') },
      variables: { ...(extra.variables ?? {}) },
    });
  };

  /** Abre la cinta para escribir: queda vacía, con los tramos que va a recibir. */
  const abrirParaEscribir = (c: Cinta, tamanos: readonly number[]): void => {
    const total = tamanos.reduce((s, t) => s + t, 0);
    cintas[c] = {
      valores: Array.from({ length: total }, () => null),
      tamanos: [...tamanos],
      leidas: 0,
      escritas: 0,
    };
  };

  /** Vuelve a leer la cinta desde el principio, partida en estos tramos. */
  const abrirParaLeer = (c: Cinta, tamanos: readonly number[]): void => {
    const cinta = cintas[c];
    if (cinta.escritas !== cinta.valores.length) throw new Error(`${c} quedó a medio escribir.`);
    cintas[c] = { ...cinta, tamanos: [...tamanos], leidas: 0 };
  };

  /** Lo que hay escrito en la cinta. */
  const contenido = (c: Cinta): number[] =>
    cintas[c].valores.map((v) => {
      if (v === null) throw new Error(`${c} tiene celdas sin escribir.`);
      return v;
    });

  /** La próxima celda por leer, sin consumirla. */
  const mirar = (c: Cinta): { readonly v: number; readonly i: number } | null => {
    const cinta = cintas[c];
    if (cinta.leidas >= cinta.valores.length) return null;
    const v = en(cinta.valores, cinta.leidas);
    if (v === null) throw new Error(`${c} tiene una celda sin escribir.`);
    return { v, i: cinta.leidas };
  };

  const avanzar = (c: Cinta): void => {
    cintas[c].leidas++;
  };

  const escribir = (c: Cinta, v: number): number => {
    const cinta = cintas[c];
    const i = cinta.escritas;
    if (i >= cinta.valores.length) throw new Error(`${c} no tiene lugar para escribir.`);
    cinta.valores[i] = v;
    cinta.escritas++;
    return i;
  };

  const empezarPasada = (): number => ++pasada;

  return {
    pasos,
    paso,
    abrirParaEscribir,
    abrirParaLeer,
    contenido,
    mirar,
    avanzar,
    escribir,
    empezarPasada,
    pasadaActual: () => pasada,
  };
}

type Grabador = ReturnType<typeof grabador>;

/** Reparte F en F1 y F2 alternando tramos (`destinos[i]` = cinta del valor i). */
function repartir(
  g: Grabador,
  tramosLectura: readonly number[],
  destinos: readonly ('F1' | 'F2')[],
  mensaje: (i: number, v: number, destino: 'F1' | 'F2') => string,
  variables: () => Record<string, number>,
  tramosEscritura: (contenidoDestino: readonly number[]) => number[],
): void {
  const f = g.contenido('F');
  const para = (c: 'F1' | 'F2') => f.filter((_, i) => destinos[i] === c);
  g.abrirParaLeer('F', tramosLectura);
  g.abrirParaEscribir('F1', tramosEscritura(para('F1')));
  g.abrirParaEscribir('F2', tramosEscritura(para('F2')));
  for (let i = 0; i < f.length; i++) {
    const leida = g.mirar('F');
    if (leida === null) throw new Error('F se acabó antes de tiempo.');
    const destino = en(destinos, i);
    const explicacion = mensaje(i, leida.v, destino);
    const j = g.escribir(destino, leida.v);
    g.paso('rep', explicacion, {
      fase: 'repartir',
      lee: { F: leida.i },
      escribe: { cinta: destino, i: j },
      variables: variables(),
    });
    g.avanzar('F');
  }
}

/**
 * Mezcla los tramos de F1 y F2 de a pares en F. `tramos1` y `tramos2` son los
 * tramos de cada cinta tal como se leen. Devuelve cuántos tramos escribió.
 */
function mezclar(
  g: Grabador,
  tramos1: readonly (readonly number[])[],
  tramos2: readonly (readonly number[])[],
  variables: (tramo: number) => Record<string, number>,
  porValor: boolean,
): number {
  const total = Math.max(tramos1.length, tramos2.length);
  const tamanos = Array.from(
    { length: total },
    (_, k) => (tramos1[k]?.length ?? 0) + (tramos2[k]?.length ?? 0),
  );
  g.abrirParaLeer(
    'F1',
    tramos1.map((t) => t.length),
  );
  g.abrirParaLeer(
    'F2',
    tramos2.map((t) => t.length),
  );
  g.abrirParaEscribir('F', tamanos);
  for (let k = 0; k < total; k++) {
    const t1 = tramos1[k] ?? [];
    const t2 = tramos2[k] ?? [];
    const vars = variables(k + 1);
    const anuncio =
      t1.length > 0 && t2.length > 0
        ? `Tramo ${String(k + 1)} de F: se mezcla el tramo de F1 (${texto(t1)}) con el de F2 (${texto(t2)}).`
        : `${t1.length > 0 ? 'F2' : 'F1'} ya no tiene tramos: el tramo de ${t1.length > 0 ? 'F1' : 'F2'} (${texto(t1.length > 0 ? t1 : t2)}) se copia tal cual en F.`;
    g.paso('par', anuncio, { fase: 'mezclar', abierto: { cinta: 'F', tramo: k }, variables: vars });
    let i = 0;
    let j = 0;
    while (i < t1.length && j < t2.length) {
      const a = g.mirar('F1');
      const b = g.mirar('F2');
      if (a === null || b === null) throw new Error('Una cinta se acabó antes que su tramo.');
      const desdeF1 = a.v <= b.v;
      const v = desdeF1 ? a.v : b.v;
      const escrita = g.escribir('F', v);
      g.paso(
        desdeF1 ? 'f1' : 'f2',
        `¿${String(a.v)} ≤ ${String(b.v)}? ${desdeF1 ? 'Sí' : 'No'}: F escribe el ${String(v)} y ${desdeF1 ? 'F1' : 'F2'} avanza.`,
        {
          fase: 'mezclar',
          lee: { F1: a.i, F2: b.i },
          escribe: { cinta: 'F', i: escrita },
          variables: vars,
        },
      );
      g.avanzar(desdeF1 ? 'F1' : 'F2');
      if (desdeF1) i++;
      else j++;
    }
    copiarResto(g, 'F1', t1, i, t2, porValor, vars);
    copiarResto(g, 'F2', t2, j, t1, porValor, vars);
  }
  return total;
}

/** Copia lo que queda del tramo `tramo` de la cinta `c`, desde la celda `desde`. */
function copiarResto(
  g: Grabador,
  c: 'F1' | 'F2',
  tramo: readonly number[],
  desde: number,
  tramoOtra: readonly number[],
  porValor: boolean,
  vars: Record<string, number>,
): void {
  const otra = c === 'F1' ? 'F2' : 'F1';
  for (let i = desde; i < tramo.length; i++) {
    const leida = g.mirar(c);
    if (leida === null) throw new Error(`${c} se acabó antes que su tramo.`);
    let mensaje: string;
    if (tramoOtra.length === 0) {
      mensaje = `F copia el ${String(leida.v)} de ${c}.`;
    } else if (i === desde) {
      // El tramo de la otra cinta acaba de terminar: se dice por qué.
      const siguiente = g.mirar(otra);
      const ultimo = en(tramoOtra, tramoOtra.length - 1);
      const motivo = !porValor
        ? 'ya dio todos sus números'
        : siguiente === null
          ? `${otra} se acabó`
          : `lo que sigue en ${otra}, el ${String(siguiente.v)}, es menor que ${String(ultimo)}: ya es otro tramo`;
      mensaje = `El tramo de ${otra} terminó (${motivo}). F copia el ${String(leida.v)} que queda del tramo de ${c}.`;
    } else {
      mensaje = `F copia el ${String(leida.v)}, que también queda del tramo de ${c}.`;
    }
    const escrita = g.escribir('F', leida.v);
    g.paso(c === 'F1' ? 'r1' : 'r2', mensaje, {
      fase: 'mezclar',
      lee: { [c]: leida.i },
      escribe: { cinta: 'F', i: escrita },
      variables: vars,
    });
    g.avanzar(c);
  }
}

function directa(valores: readonly number[]): Omit<PasoMezcla, 'pasadas'>[] {
  const n = valores.length;
  const g = grabador(
    valores,
    tramosDe(valores, 1).map((t) => t.length),
  );
  g.paso(
    'head',
    n === 1
      ? 'F tiene un solo número.'
      : `F tiene ${String(n)} números. La mezcla directa los ve como tramos de 1, luego de 2, de 4…, hasta que un tramo los tenga a todos.`,
    { fase: 'inicio', variables: { n } },
  );
  let t = 1;
  for (;;) {
    if (t >= n) {
      g.paso(
        't',
        n === 1
          ? 't = 1 no es menor que n = 1: un solo número ya está ordenado, no hace falta ninguna pasada.'
          : `t = ${String(t)} ya no es menor que n = ${String(n)}: un tramo tiene todos los números y el while termina.`,
        { fase: 'fin', variables: { n, t } },
      );
      break;
    }
    const pasada = g.empezarPasada();
    g.paso(
      't',
      `t = ${String(t)} < ${String(n)}: pasada ${String(pasada)}. Se reparte F en tramos de ${String(t)} y se mezclan de a dos en tramos de ${String(2 * t)}.`,
      { fase: 'repartir', variables: { n, t } },
    );
    const destinos = valores.map((_, i) => (Math.floor(i / t) % 2 === 0 ? 'F1' : 'F2'));
    repartir(
      g,
      tramosDe(g.contenido('F'), t).map((x) => x.length),
      destinos,
      (i, v, destino) =>
        i % t === 0
          ? `F lee el ${String(v)}: empieza el tramo ${String(Math.floor(i / t) + 1)} de F, que va a ${destino}.`
          : `F lee el ${String(v)} y lo escribe en ${destino}: sigue el tramo ${String(Math.floor(i / t) + 1)} de F.`,
      () => ({ n, t }),
      (lista) => tramosDe(lista, t).map((x) => x.length),
    );
    mezclar(
      g,
      tramosDe(g.contenido('F1'), t),
      tramosDe(g.contenido('F2'), t),
      (tramo) => ({ n, t, tramo }),
      false,
    );
    t *= 2;
    g.paso(
      'dup',
      t >= n
        ? `t = ${String(t)}: F quedó en un solo tramo ordenado, con los ${String(n)}.`
        : n % t === 0
          ? `t = ${String(t)}: F quedó en tramos ordenados de ${String(t)}.`
          : `t = ${String(t)}: F quedó en tramos ordenados de ${String(t)}; el último, de ${String(n % t)}.`,
      { fase: 'mezclar', variables: { n, t } },
    );
  }
  const P = g.pasadaActual();
  g.paso(
    'end',
    P === 0
      ? '¡Ordenado! Con un solo número no hubo nada que mezclar.'
      : `¡Ordenado en ${plural(P, 'pasada', 'pasadas')}! La directa siempre hace las mismas: los tramos se duplican hasta tener los ${String(n)}.`,
    { fase: 'fin', variables: { n, t } },
  );
  return g.pasos;
}

function natural(valores: readonly number[]): Omit<PasoMezcla, 'pasadas'>[] {
  const n = valores.length;
  const iniciales = tramosNaturales(valores);
  const g = grabador(
    valores,
    iniciales.map((t) => t.length),
  );
  g.paso(
    'head',
    iniciales.length === 1
      ? `F tiene ${plural(n, 'número', 'números')} en un solo tramo ordenado. La natural igual hace una pasada: lo descubre al mezclar.`
      : `F tiene ${String(n)} números en ${String(iniciales.length)} tramos que ya vienen ordenados: ${iniciales.map(texto).join(' | ')}.`,
    { fase: 'inicio', variables: { n } },
  );
  let escritos = 0;
  do {
    const pasada = g.empezarPasada();
    const f = g.contenido('F');
    const lectura = tramosNaturales(f);
    g.paso(
      'do',
      lectura.length === 1
        ? `Pasada ${String(pasada)}: F tiene un solo tramo; va entero a F1 y F2 queda vacío.`
        : `Pasada ${String(pasada)}: se reparten los ${String(lectura.length)} tramos de F, uno a F1 y el siguiente a F2.`,
      { fase: 'repartir', variables: { pasada, tramos: lectura.length } },
    );
    // A qué cinta va cada valor: se cambia de cinta donde F baja.
    const destinos: ('F1' | 'F2')[] = [];
    let destino: 'F1' | 'F2' = 'F1';
    for (let i = 0; i < f.length; i++) {
      if (i > 0 && en(f, i) < en(f, i - 1)) destino = destino === 'F1' ? 'F2' : 'F1';
      destinos.push(destino);
    }
    const ultimos: Record<'F1' | 'F2', number | null> = { F1: null, F2: null };
    repartir(
      g,
      lectura.map((t) => t.length),
      destinos,
      (i, v, dest) => {
        const anterior = i > 0 ? en(f, i - 1) : null;
        const ultimo = ultimos[dest];
        ultimos[dest] = v;
        if (anterior === null) return `F lee el ${String(v)}: el primer tramo va a F1.`;
        if (v >= anterior)
          return `F lee el ${String(v)} y lo escribe en ${dest}: ${String(v)} ≥ ${String(anterior)}, sigue el mismo tramo.`;
        const base = `F lee el ${String(v)}: es menor que ${String(anterior)}, ahí empieza otro tramo y va a ${dest}.`;
        return ultimo !== null && ultimo <= v
          ? `${base} Como en ${dest} el último es ${String(ultimo)} ≤ ${String(v)}, este tramo se junta con el anterior: ${dest} lo leerá como uno solo.`
          : base;
      },
      () => ({ pasada }),
      (lista) => tramosNaturales(lista).map((x) => x.length),
    );
    escritos = mezclar(
      g,
      tramosNaturales(g.contenido('F1')),
      tramosNaturales(g.contenido('F2')),
      (tramo) => ({ pasada, tramo }),
      true,
    );
    // Los tramos escritos en F nunca se juntan al releerlo: el tramo k + 1 empieza
    // con un valor menor que el último del tramo k de F1 (o de F2), y ese último
    // está en el tramo k de F. Si no se cumpliera, la cuenta del do-while mentiría.
    if (tramosNaturales(g.contenido('F')).length !== escritos) {
      throw new Error('Los tramos escritos en F no son los que se leerán.');
    }
    g.paso(
      'cuenta',
      escritos === 1
        ? 'Se escribió un solo tramo: F está ordenado y el do-while termina.'
        : `Se escribieron ${String(escritos)} tramos en F: como ${String(escritos)} > 1, otra pasada.`,
      { fase: escritos === 1 ? 'fin' : 'mezclar', variables: { pasada, tramos: escritos } },
    );
  } while (escritos > 1);
  const P = g.pasadaActual();
  g.paso(
    'end',
    n === 1
      ? '¡Ordenado en 1 pasada! Con un solo número igual hizo una: el do-while lo descubre al mezclar.'
      : P < pasadasDirecta(n)
        ? `¡Ordenado en ${plural(P, 'pasada', 'pasadas')}! Aprovechó los tramos que ya venían ordenados: la directa haría ${String(pasadasDirecta(n))}.`
        : `¡Ordenado en ${plural(P, 'pasada', 'pasadas')}! Con esta entrada, sus tramos no alcanzaron para ahorrar pasadas: las mismas que la directa.`,
    { fase: 'fin', variables: { pasada: P, tramos: 1 } },
  );
  return g.pasos;
}

/** Comprueba la entrada y genera todos los pasos. */
export function pasosMezcla(algoritmo: AlgoritmoMezcla, entrada: unknown): PasoMezcla[] {
  if (!ALGORITMOS_MEZCLA.includes(algoritmo)) throw new ErrorMezcla('Algoritmo desconocido.');
  const valores = comprobarLista(entrada, TOPES_MEZCLA, (m) => new ErrorMezcla(m));
  const pasos = algoritmo === 'directa' ? directa(valores) : natural(valores);
  const pasadas = pasos.at(-1)?.pasada ?? 0;
  return pasos.map((p) => ({ ...p, pasadas }));
}
