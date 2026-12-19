// Tarjetas de repaso en tres cajas: lógica pura que comparten la isla y los tests.
//
// Cada tarjeta respondida está en una caja. «Lo sé» la sube una caja (hasta la 3)
// y «Repasar» la devuelve a la 1. Una ronda toma primero las de la caja 1, después
// las que no se han visto, y al final las de la 2 y la 3: así las de «Repasar»
// vuelven antes. Dentro de una caja, primero la que lleva más tiempo sin salir.
//
// Se guarda solo en qué caja está cada tarjeta, por su identificador: sin fechas,
// sin textos y sin datos personales.

import { esSlugMateria } from '../config/site.ts';
import { escribir, leer, obtenerAlmacen, type Almacen, type DefinicionClave } from './storage.ts';
import { error, ok, type Validador } from './validation.ts';

/** Identificadores de las tarjetas de las cajas 1, 2 y 3, por orden de llegada. */
export type Cajas = readonly [readonly string[], readonly string[], readonly string[]];
export type Respuesta = 'lo-se' | 'repasar';

export const CAJAS_VACIAS: Cajas = [[], [], []];
/** Cuántas tarjetas salen en una ronda, como mucho. */
export const TARJETAS_POR_RONDA = 12;
/** Una tarjeta de «Repasar» vuelve a salir en la misma ronda después de estas otras. */
export const VUELVE_TRAS = 3;
/** Tope de tarjetas guardadas por materia (caben en el tope de tamaño de storage.ts). */
export const MAX_TARJETAS = 1000;
/** Identificador de una tarjeta: 8 cifras hexadecimales (src/lib/repaso.ts). */
export const ID_TARJETA = /^[0-9a-f]{8}$/;

/**
 * Lista blanca de lo leído del navegador: exactamente tres listas, solo con
 * identificadores bien formados, sin repetir ninguno y con un tope. Si algo no
 * cuadra se descarta entero: no se adivina en qué caja iba cada tarjeta.
 */
export const validarCajas: Validador<Cajas> = (entrada) => {
  if (!Array.isArray(entrada) || entrada.length !== 3) {
    return error('Las tarjetas guardadas no son tres cajas.');
  }
  const vistas = new Set<string>();
  const cajas: string[][] = [];
  for (const caja of entrada as readonly unknown[]) {
    if (!Array.isArray(caja) || caja.length > MAX_TARJETAS) {
      return error('Una caja guardada no es una lista o es demasiado larga.');
    }
    const copia: string[] = [];
    for (const id of caja as readonly unknown[]) {
      if (typeof id !== 'string' || !ID_TARJETA.test(id) || vistas.has(id)) {
        return error('Hay una tarjeta guardada mal formada o repetida.');
      }
      vistas.add(id);
      copia.push(id);
    }
    cajas.push(copia);
  }
  const [una = [], dos = [], tres = []] = cajas;
  return vistas.size > MAX_TARJETAS
    ? error('Hay demasiadas tarjetas guardadas.')
    : ok([una, dos, tres]);
};

/** `cuaderno:v1:tarjetas:<materia>`. Solo materias del sitio. */
export function claveTarjetas(materia: string): DefinicionClave<Cajas> {
  if (!esSlugMateria(materia)) throw new Error(`claveTarjetas: materia no válida «${materia}».`);
  return {
    nombre: `tarjetas:${materia}`,
    version: 1,
    validar: validarCajas,
    porDefecto: CAJAS_VACIAS,
  };
}

/** Caja de una tarjeta (1, 2 o 3), o 0 si todavía no se ha respondido. */
export function cajaDe(cajas: Cajas, id: string): 0 | 1 | 2 | 3 {
  if (cajas[0].includes(id)) return 1;
  if (cajas[1].includes(id)) return 2;
  return cajas[2].includes(id) ? 3 : 0;
}

/**
 * Mueve la tarjeta según la respuesta y la deja al final de su caja nueva. Una
 * sin ver cuenta como de la caja 1: con «Lo sé» pasa a la 2.
 */
export function responder(cajas: Cajas, id: string, respuesta: Respuesta): Cajas {
  const destino = respuesta === 'repasar' ? 1 : cajaDe(cajas, id) >= 2 ? 3 : 2;
  const mover = (caja: readonly string[], numero: number): string[] => {
    const resto = caja.filter((otra) => otra !== id);
    return numero === destino ? [...resto, id] : resto;
  };
  return [mover(cajas[0], 1), mover(cajas[1], 2), mover(cajas[2], 3)];
}

/** Quita las tarjetas que ya no existen (su pregunta cambió o se retiró). */
export function podar(cajas: Cajas, existentes: ReadonlySet<string>): Cajas {
  const quedan = (caja: readonly string[]): string[] => caja.filter((id) => existentes.has(id));
  return [quedan(cajas[0]), quedan(cajas[1]), quedan(cajas[2])];
}

export interface Conteo {
  readonly sinVer: number;
  readonly cajas: readonly [number, number, number];
}

/** Cuántas de `ids` hay en cada caja y cuántas faltan por ver. */
export function contar(cajas: Cajas, ids: readonly string[]): Conteo {
  const cuenta = [0, 0, 0, 0];
  for (const id of ids) {
    const caja = cajaDe(cajas, id);
    cuenta[caja] = (cuenta[caja] ?? 0) + 1;
  }
  const [sinVer = 0, una = 0, dos = 0, tres = 0] = cuenta;
  return { sinVer, cajas: [una, dos, tres] };
}

/** Las tarjetas de una ronda, entre las de `ids` (en el orden del sílabo). */
export function armarRonda(
  cajas: Cajas,
  ids: readonly string[],
  cantidad = TARJETAS_POR_RONDA,
): string[] {
  const pedidas = new Set(ids);
  const de = (caja: readonly string[]): string[] => caja.filter((id) => pedidas.has(id));
  const sinVer = ids.filter((id) => cajaDe(cajas, id) === 0);
  return [...de(cajas[0]), ...sinVer, ...de(cajas[1]), ...de(cajas[2])].slice(0, cantidad);
}

/**
 * La ronda después de responder la primera tarjeta: con «Lo sé» sale; con
 * «Repasar» vuelve tras otras pocas (o al final, si quedan menos).
 */
export function avanzar(ronda: readonly string[], respuesta: Respuesta): string[] {
  const [actual, ...resto] = ronda;
  if (actual === undefined || respuesta === 'lo-se') return resto;
  return [...resto.slice(0, VUELVE_TRAS), actual, ...resto.slice(VUELVE_TRAS)];
}

export interface GuardadoTarjetas {
  /** Las cajas de ahora mismo, ya validadas y sin tarjetas retiradas. */
  leer(): Cajas;
  /** Anota una respuesta. Devuelve false si solo vale para esta página. */
  anotar(id: string, respuesta: Respuesta): boolean;
  /** Suelta lo que hubiera en memoria (al borrar los datos del navegador). */
  olvidar(): void;
}

/**
 * Lee y escribe las cajas de una materia. Vuelve a leer antes de cada cambio: así
 * no revive lo que se acaba de borrar ni pisa lo que anotó otra pestaña. Si el
 * navegador no deja guardar, sigue en memoria hasta cerrar la página.
 */
export function guardadoTarjetas(
  materia: string,
  existentes: ReadonlySet<string>,
  almacen: Almacen | null = obtenerAlmacen(),
): GuardadoTarjetas {
  const clave = claveTarjetas(materia);
  let enMemoria: Cajas | null = null;
  const actuales = (): Cajas => enMemoria ?? podar(leer(clave, almacen), existentes);
  return {
    leer: actuales,
    anotar(id, respuesta) {
      const nuevas = responder(actuales(), id, respuesta);
      const guardado = escribir(clave, nuevas, almacen);
      enMemoria = guardado ? null : nuevas;
      return guardado;
    },
    olvidar() {
      enMemoria = null;
    },
  };
}
