// Unidades que el lector marcó como estudiadas: lógica pura que comparten el botón
// «Estudiado» de cada unidad, el mapa del sílabo y los tests.
//
// Se guarda solo la lista de números de unidad: sin fechas, sin el orden en que se
// marcaron y sin datos personales.

import { esSlugMateria } from '../config/site.ts';
import { NUMERO_UNIDAD } from './indice.ts';
import { escribir, leer, obtenerAlmacen, type Almacen, type DefinicionClave } from './storage.ts';
import { error, ok, type Validador } from './validation.ts';

/** Números de unidad («0», «1.1»), sin repetir y ordenados. */
export type Estudiadas = readonly string[];

/** Tope de unidades guardadas por materia. */
export const MAX_ESTUDIADAS = 100;

/**
 * Lista blanca de lo leído del navegador: una lista corta de números de unidad bien
 * formados y sin repetir. Si algo no cuadra, se descarta entera.
 */
export const validarEstudiadas: Validador<Estudiadas> = (entrada) => {
  if (!Array.isArray(entrada) || entrada.length > MAX_ESTUDIADAS) {
    return error('Las unidades estudiadas no son una lista o son demasiadas.');
  }
  const numeros = new Set<string>();
  for (const numero of entrada as readonly unknown[]) {
    if (typeof numero !== 'string' || !NUMERO_UNIDAD.test(numero) || numeros.has(numero)) {
      return error('Hay una unidad estudiada mal formada o repetida.');
    }
    numeros.add(numero);
  }
  return ok([...numeros]);
};

/** `cuaderno:v1:progreso:<materia>`. Solo materias del sitio. */
export function claveProgreso(materia: string): DefinicionClave<Estudiadas> {
  if (!esSlugMateria(materia)) throw new Error(`claveProgreso: materia no válida «${materia}».`);
  return {
    nombre: `progreso:${materia}`,
    version: 1,
    validar: validarEstudiadas,
    porDefecto: [],
  };
}

export function leerEstudiadas(
  materia: string,
  almacen: Almacen | null = obtenerAlmacen(),
): Estudiadas {
  return leer(claveProgreso(materia), almacen);
}

/** Orden del sílabo: «2.1» va antes que «10.1». */
const porNumero = (a: string, b: string): number => a.localeCompare(b, 'es', { numeric: true });

/**
 * Marca o desmarca una unidad. Vuelve a leer antes de guardar: así no revive lo que
 * se acaba de borrar ni pisa lo que marcó otra pestaña. Devuelve false si no se pudo.
 */
export function marcarEstudiada(
  materia: string,
  numero: string,
  estudiada: boolean,
  almacen: Almacen | null = obtenerAlmacen(),
): boolean {
  const otras = leerEstudiadas(materia, almacen).filter((n) => n !== numero);
  const lista = estudiada ? [...otras, numero].sort(porNumero) : otras;
  return escribir(claveProgreso(materia), lista, almacen);
}

export interface UnidadDelMapa {
  readonly numero: string;
  readonly titulo: string;
}

/** La línea de arriba del mapa: cuánto va y qué falta. Las unidades que ya no existen no cuentan. */
export function resumenEstudiadas(
  unidades: readonly UnidadDelMapa[],
  estudiadas: Estudiadas,
): string {
  const faltan = unidades.filter((u) => !estudiadas.includes(u.numero));
  const [proxima] = faltan;
  const total = String(unidades.length);
  if (proxima === undefined) return `Estudiaste las ${total} unidades publicadas.`;
  if (faltan.length === unidades.length) {
    return 'Todavía no marcas ninguna unidad. El botón «Estudiado» está al final de cada una.';
  }
  const hechas = `Llevas ${String(unidades.length - faltan.length)} de ${total} unidades estudiadas.`;
  const cual = `${proxima.numero} ${proxima.titulo}`;
  return faltan.length === 1
    ? `${hechas} Te falta una: ${cual}.`
    : `${hechas} Te faltan ${String(faltan.length)}; la primera es ${cual}.`;
}
