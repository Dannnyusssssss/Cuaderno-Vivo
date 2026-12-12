// Motor de la tabla hash (DOMAIN.md §3, 2.3; DESIGN.md §5, «Tabla hash»), por
// encadenamiento y por sondeo lineal, portado del generador del HTML
// «Ordenamientos a lápiz y papel» con los mismos pasos: se insertan las claves en
// orden (posicion = clave % m) y después se busca una. Cada paso trae la tabla
// entera, la casilla de este paso, el nodo o la clave del paso dentro de esa
// casilla, las casillas ya probadas (sondeo lineal), si se encontró, dónde, y la
// línea de TablaHash.cpp o TablaLineal.cpp que corre (LINEAS_HASH; su número sale
// de src/lib/lineas-hash.ts).
//
// Lógica pura: sin DOM, sin azar, sin reloj. Fuera de los topes lanza ErrorHash
// antes de generar nada.

import { comprobarEntero, comprobarLista, en, type TopesLista } from './lista-numeros.ts';

export class ErrorHash extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorHash';
  }
}

export const METODOS_HASH = ['encadenamiento', 'sondeo'] as const;
export type MetodoHash = (typeof METODOS_HASH)[number];

/** Tamaños de tabla del HTML (primos, para repartir mejor). */
export const TAMANOS_TABLA = [5, 7, 11] as const;
export type TamanoTabla = (typeof TAMANOS_TABLA)[number];

/**
 * Hasta 12 claves no negativas, como el HTML. El HTML no ponía tope al valor:
 * aquí, de 0 a 999 (también la que se busca; una negativa daría una casilla
 * negativa con %).
 */
export const TOPES_HASH: TopesLista = { min: 0, max: 999, maxCantidad: 12, minCantidad: 1 };

export const EJEMPLO_HASH = {
  claves: [15, 27, 8, 22, 5, 12],
  m: 7,
  buscada: 22,
} as const satisfies { claves: readonly number[]; m: TamanoTabla; buscada: number };

/**
 * Nombres de las líneas que corren en cada paso, por método. Encadenamiento
 * (TablaHash.cpp): vacia (el constructor deja cada casilla en NULL), hash (int
 * pos = hash(x); al insertar), enlaza (la cabeza pasa a ser el nodo nuevo), busca
 * (aux toma la cabeza de su casilla), avanza (no es: aux = aux->getSig();), ret
 * (return true;) y fin (return false;). Sondeo lineal (TablaLineal.cpp): vacia
 * (cada casilla en -1), hash, sigue (ocupada: pos = (pos + 1) % m; al insertar),
 * guarda, llena (return false;), busca (int pos = hash(x); al buscar), salta (no
 * es: la siguiente), vacio (casilla libre: return -1;), ret (return pos;) y fin
 * (recorrió toda la tabla: el último return -1;).
 */
export const LINEAS_HASH = {
  encadenamiento: ['vacia', 'hash', 'enlaza', 'busca', 'avanza', 'ret', 'fin'],
  sondeo: ['vacia', 'hash', 'sigue', 'guarda', 'llena', 'busca', 'salta', 'vacio', 'ret', 'fin'],
} as const satisfies Record<MetodoHash, readonly string[]>;
export type LineaHash = (typeof LINEAS_HASH)[MetodoHash][number];

export interface PasoHash {
  readonly mensaje: string;
  /** Encadenamiento: la lista de cada casilla, de la cabeza al final. */
  readonly listas: readonly (readonly number[])[];
  /** Sondeo lineal: la clave de cada casilla, o null si está libre. */
  readonly casillas: readonly (number | null)[];
  /** La casilla de este paso. */
  readonly activa: number | null;
  /** La casilla donde se encontró la clave buscada. */
  readonly encontrada: number | null;
  /**
   * Dentro de la casilla activa, el nodo de este paso (encadenamiento, contado
   * desde la cabeza) o su clave (sondeo lineal: 0); null si el paso no señala
   * ninguno.
   */
  readonly nodo: number | null;
  /**
   * Sondeo lineal: las casillas ya probadas (y ocupadas) en esta inserción o en
   * la búsqueda, en el orden en que se probaron, sin la del paso. En
   * encadenamiento, siempre vacía.
   */
  readonly probadas: readonly number[];
  readonly linea: LineaHash;
}

/** Comprueba la entrada y genera los pasos: insertar cada clave y buscar `buscada`. */
export function pasosHash(
  metodo: MetodoHash,
  m: unknown,
  claves: unknown,
  buscada: unknown,
): PasoHash[] {
  if (!METODOS_HASH.includes(metodo)) throw new ErrorHash('Método desconocido.');
  if (typeof m !== 'number' || !TAMANOS_TABLA.some((t) => t === m)) {
    throw new ErrorHash(`La tabla tiene ${TAMANOS_TABLA.join(', ')} casillas.`);
  }
  const error = (mensaje: string) => new ErrorHash(mensaje);
  const lista = comprobarLista(claves, TOPES_HASH, error);
  const x = comprobarEntero(buscada, TOPES_HASH.min, TOPES_HASH.max, error);

  const listas: number[][] = Array.from({ length: m }, () => []);
  const casillas: (number | null)[] = Array.from({ length: m }, () => null);
  let probadas: number[] = [];
  const pasos: PasoHash[] = [];
  const paso = (
    linea: LineaHash,
    activa: number | null,
    encontrada: number | null,
    nodo: number | null,
    mensaje: string,
  ): void => {
    pasos.push({
      mensaje,
      listas: listas.map((l) => [...l]),
      casillas: [...casillas],
      activa,
      encontrada,
      nodo,
      probadas: [...probadas],
      linea,
    });
  };
  const M = String(m);

  paso(
    'vacia',
    null,
    null,
    null,
    `Tabla vacía de m = ${M} casillas. Se insertarán las claves en orden.`,
  );
  for (const k of lista) {
    const pos = k % m;
    if (metodo === 'encadenamiento') {
      const colision = en(listas, pos).length > 0 ? ' Casilla ocupada: colisión, se encadena.' : '';
      paso(
        'hash',
        pos,
        null,
        null,
        `Insertar ${String(k)}: ${String(k)} % ${M} = ${String(pos)}.${colision}`,
      );
      en(listas, pos).unshift(k);
      paso(
        'enlaza',
        pos,
        null,
        0,
        `Se crea el nodo y queda al inicio de la lista de la casilla ${String(pos)}: apunta a la cabeza que había y pasa a ser la nueva cabeza.`,
      );
    } else {
      let p = pos;
      let intentos = 0;
      probadas = [];
      paso('hash', p, null, null, `Insertar ${String(k)}: ${String(k)} % ${M} = ${String(p)}.`);
      while (intentos < m && casillas[p] !== null) {
        paso(
          'sigue',
          p,
          null,
          0,
          `Casilla ${String(p)} ocupada por ${String(casillas[p])}: colisión. Prueba (${String(p)} + 1) % ${M} = ${String((p + 1) % m)}.`,
        );
        probadas.push(p);
        p = (p + 1) % m;
        intentos++;
      }
      if (intentos < m) {
        casillas[p] = k;
        paso('guarda', p, null, 0, `Casilla ${String(p)} libre: se guarda el ${String(k)}.`);
      } else {
        paso('llena', null, null, null, `Tabla llena: no se pudo insertar ${String(k)}.`);
      }
    }
  }

  const pos = x % m;
  probadas = [];
  paso(
    'busca',
    pos,
    null,
    null,
    `Ahora buscamos ${String(x)}: ${String(x)} % ${M} = ${String(pos)}.`,
  );
  if (metodo === 'encadenamiento') {
    const cadena = en(listas, pos);
    let hallado = false;
    for (let j = 0; j < cadena.length; j++) {
      if (cadena[j] === x) {
        paso(
          'ret',
          pos,
          pos,
          j,
          `Recorre la lista de la casilla ${String(pos)}: el nodo ${String(j + 1)} tiene ${String(x)}. Encontrado (return true;).`,
        );
        hallado = true;
        break;
      }
      paso(
        'avanza',
        pos,
        null,
        j,
        `Nodo con ${String(cadena[j])}: no es. Avanza al siguiente (aux = aux->getSig();).`,
      );
    }
    if (!hallado)
      paso('fin', pos, null, null, 'Llegó a NULL sin encontrarlo: return false; (no está).');
  } else {
    let q = pos;
    let intentos = 0;
    let hallado = false;
    while (intentos < m) {
      const c = en(casillas, q);
      if (c === null) {
        paso(
          'vacio',
          q,
          null,
          null,
          `Casilla ${String(q)} vacía: la ruta terminó. return -1; (no está).`,
        );
        break;
      }
      if (c === x) {
        paso(
          'ret',
          q,
          q,
          0,
          `Casilla ${String(q)} tiene ${String(x)}: encontrado en la posición ${String(q)}.`,
        );
        hallado = true;
        break;
      }
      paso(
        'salta',
        q,
        null,
        0,
        `Casilla ${String(q)} tiene ${String(c)}: no es. Prueba la siguiente.`,
      );
      probadas.push(q);
      q = (q + 1) % m;
      intentos++;
    }
    if (!hallado && intentos >= m) {
      paso('fin', null, null, null, 'Recorrió toda la tabla sin encontrarlo: return -1;');
    }
  }
  return pasos;
}
