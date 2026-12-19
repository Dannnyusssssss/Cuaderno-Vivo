// Acceso a los ejercicios de C++ (cpp/<materia>/<unidad>/<ejercicio>/) en el
// build, en los tests y en check-cpp. Una sola fuente: el código que se muestra
// es el archivo que se compila y se prueba.
//
// Las rutas se validan con lista blanca y se comprueba que no salgan de cpp/:
// un componente MDX con una ruta mal escrita (o con «..») detiene el build.

import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { bugDe, ErrorBug, TOPE_BUG_BYTES, type ArchivoBug } from './encuentra-bug.ts';
import { ErrorHuecos, huecosDe, type ArchivoHuecos } from './huecos.ts';
import { esquemaMetaEjercicio, type MetaEjercicio } from './meta-ejercicio.ts';
import { RUTA_EJERCICIO } from './nombres-cpp.ts';
import { compararEjercicio, leerClases, leerFunciones } from './uml.ts';

/** Carpeta cpp/ del proyecto (el build y los tests corren desde la raíz). */
export function carpetaCpp(raiz: string = process.cwd()): string {
  return resolve(raiz, 'cpp');
}

/** Carpeta absoluta de un ejercicio; lanza si la ruta no es válida. */
export function carpetaEjercicio(ruta: string, raiz?: string): string {
  if (!RUTA_EJERCICIO.test(ruta)) {
    throw new Error(
      `Ruta de ejercicio inválida «${ruta}» (ej.: «estructura-de-datos/00-bases/nodo-cadena»).`,
    );
  }
  const base = carpetaCpp(raiz);
  const carpeta = resolve(base, ruta);
  const relativa = relative(base, carpeta);
  if (relativa === '' || relativa.startsWith('..') || isAbsolute(relativa)) {
    throw new Error(`La ruta «${ruta}» sale de cpp/.`);
  }
  // Con enlaces simbólicos, la carpeta real podría estar fuera de cpp/.
  if (existsSync(carpeta)) {
    const real = relative(realpathSync(base), realpathSync(carpeta));
    if (real === '' || real.startsWith('..') || isAbsolute(real)) {
      throw new Error(`La ruta «${ruta}» lleva fuera de cpp/.`);
    }
  }
  return carpeta;
}

/** Lee y valida el meta.json de un ejercicio. */
export function leerMeta(ruta: string, raiz?: string): MetaEjercicio {
  const archivo = join(carpetaEjercicio(ruta, raiz), 'meta.json');
  if (!existsSync(archivo)) throw new Error(`cpp/${ruta}: falta meta.json.`);
  let datos: unknown;
  try {
    datos = JSON.parse(readFileSync(archivo, 'utf8')) as unknown;
  } catch {
    throw new Error(`cpp/${ruta}/meta.json no es JSON válido.`);
  }
  const resultado = esquemaMetaEjercicio.safeParse(datos);
  if (!resultado.success) {
    const detalle = resultado.error.issues
      .map((i) => `  ${i.path.map(String).join('.') || '(raíz)'}: ${i.message}`)
      .join('\n');
    throw new Error(`cpp/${ruta}/meta.json no pasa el esquema:\n${detalle}`);
  }
  return resultado.data;
}

/** Texto de un archivo del ejercicio, que debe estar listado en meta.json. */
export function leerArchivo(ruta: string, archivo: string, raiz?: string): string {
  const meta = leerMeta(ruta, raiz);
  if (!meta.archivos.includes(archivo)) {
    throw new Error(`cpp/${ruta}: «${archivo}» no está en la lista de archivos de meta.json.`);
  }
  // Saltos de línea normalizados: el código se ve igual en cualquier sistema.
  const ubicacion = join(carpetaEjercicio(ruta, raiz), archivo);
  if (lstatSync(ubicacion).isSymbolicLink()) {
    throw new Error(
      `cpp/${ruta}/${archivo} es un enlace simbólico: los ejercicios usan archivos propios.`,
    );
  }
  return readFileSync(ubicacion, 'utf8').replace(/\r\n?/g, '\n');
}

/** Texto de cada .h del ejercicio, en el orden de meta.json. */
function cabeceras(
  ruta: string,
  meta: MetaEjercicio,
  raiz?: string,
): { archivo: string; texto: string }[] {
  return meta.archivos
    .filter((a) => a.endsWith('.h'))
    .map((archivo) => ({ archivo, texto: leerArchivo(ruta, archivo, raiz) }));
}

/**
 * Comprueba el diagrama y el núcleo de examen contra los .h (uml.ts): sin
 * diagrama solo si no hay clases; cada clase de un .h, en el diagrama; cada
 * símbolo del núcleo, declarado. Lanza con la lista de diferencias (detiene el
 * build y check-cpp).
 */
export function comprobarDeclaraciones(ruta: string, raiz?: string): void {
  const meta = leerMeta(ruta, raiz);
  const diferencias = compararEjercicio(
    meta,
    cabeceras(ruta, meta, raiz).map((c) => c.texto),
  );
  if (diferencias.length > 0) {
    const lista = diferencias.map((d) => `  ${d}`).join('\n');
    throw new Error(
      `cpp/${ruta}: el diagrama o el núcleo de examen no coinciden con los .h:\n${lista}`,
    );
  }
}

/**
 * Archivos que llevan la marca del núcleo de examen: cada .h que declara una
 * clase o una función del núcleo, y el .cpp con su mismo nombre.
 */
export function archivosNucleo(ruta: string, raiz?: string): Set<string> {
  const meta = leerMeta(ruta, raiz);
  const simbolos = new Set(meta.nucleo.map((n) => n.split('::')[0] ?? n));
  const marcados = new Set<string>();
  for (const { archivo, texto } of cabeceras(ruta, meta, raiz)) {
    const declarados = [
      ...leerClases(texto).map((c) => c.nombre),
      ...leerFunciones(texto).map((f) => f.nombre),
    ];
    if (!declarados.some((d) => simbolos.has(d))) continue;
    marcados.add(archivo);
    const implementacion = archivo.replace(/\.h$/, '.cpp');
    if (meta.archivos.includes(implementacion)) marcados.add(implementacion);
  }
  return marcados;
}

/** Nombre del archivo de huecos de un archivo del ejercicio. */
export const archivoHuecos = (archivo: string): string => `${archivo}.huecos`;

/** ¿El ejercicio tiene archivo de huecos para ese archivo (listado en meta.json)? */
export function tieneHuecos(ruta: string, archivo: string, raiz?: string): boolean {
  if (!leerMeta(ruta, raiz).archivos.includes(archivo)) return false;
  return existsSync(join(carpetaEjercicio(ruta, raiz), archivoHuecos(archivo)));
}

/**
 * Huecos de un archivo del ejercicio (`<archivo>.huecos`), comprobados contra el
 * archivo real. Lanza si el archivo no está en meta.json, si falta el de huecos o
 * si no coincide (detiene el build con la línea).
 */
export function leerHuecosDe(ruta: string, archivo: string, raiz?: string): ArchivoHuecos {
  const real = leerArchivo(ruta, archivo, raiz);
  const ubicacion = join(carpetaEjercicio(ruta, raiz), archivoHuecos(archivo));
  if (!existsSync(ubicacion)) {
    throw new Error(`cpp/${ruta}: falta «${archivoHuecos(archivo)}».`);
  }
  if (lstatSync(ubicacion).isSymbolicLink()) {
    throw new Error(`cpp/${ruta}/${archivoHuecos(archivo)} es un enlace simbólico.`);
  }
  const texto = readFileSync(ubicacion, 'utf8').replace(/\r\n?/g, '\n');
  try {
    return huecosDe(texto, real);
  } catch (e) {
    const motivo = e instanceof ErrorHuecos ? e.message : String(e);
    throw new Error(`cpp/${ruta}/${archivoHuecos(archivo)}: ${motivo}`);
  }
}

/**
 * Un archivo puede tener hasta dos fallos de «Encuentra el bug», cada uno en su
 * propio archivo: `<archivo>.bug` (el 1) y `<archivo>.bug2` (el 2). Los dos se
 * validan igual contra el real.
 */
export const FALLOS = [1, 2] as const;
export type NumeroFallo = (typeof FALLOS)[number];

/** Nombre del archivo con el fallo de «Encuentra el bug» de un archivo del ejercicio. */
export const archivoBug = (archivo: string, fallo: NumeroFallo = 1): string =>
  fallo === 1 ? `${archivo}.bug` : `${archivo}.bug${String(fallo)}`;

/** ¿El ejercicio tiene ese archivo de fallo para ese archivo (listado en meta.json)? */
export function tieneBug(
  ruta: string,
  archivo: string,
  raiz?: string,
  fallo: NumeroFallo = 1,
): boolean {
  if (!leerMeta(ruta, raiz).archivos.includes(archivo)) return false;
  return existsSync(join(carpetaEjercicio(ruta, raiz), archivoBug(archivo, fallo)));
}

/** Los fallos que tiene un archivo del ejercicio (ninguno, el 1, el 2 o los dos). */
export const fallosDe = (ruta: string, archivo: string, raiz?: string): NumeroFallo[] =>
  FALLOS.filter((f) => tieneBug(ruta, archivo, raiz, f));

/**
 * El fallo de un archivo del ejercicio (`<archivo>.bug` o `<archivo>.bug2`),
 * comprobado contra el archivo real: solo cambia la línea marcada. Lanza si el
 * archivo no está en meta.json, si falta el archivo de fallo o si no coincide
 * (detiene el build con el motivo).
 */
export function leerBugDe(
  ruta: string,
  archivo: string,
  raiz?: string,
  fallo: NumeroFallo = 1,
): ArchivoBug {
  const real = leerArchivo(ruta, archivo, raiz);
  const nombreBug = archivoBug(archivo, fallo);
  const ubicacion = join(carpetaEjercicio(ruta, raiz), nombreBug);
  if (!existsSync(ubicacion)) {
    throw new Error(`cpp/${ruta}: falta «${nombreBug}».`);
  }
  const info = lstatSync(ubicacion);
  if (info.isSymbolicLink()) {
    throw new Error(`cpp/${ruta}/${nombreBug} es un enlace simbólico.`);
  }
  // El tope antes de leer: un archivo enorme no llega a cargarse en memoria.
  if (info.size > TOPE_BUG_BYTES) {
    throw new Error(`cpp/${ruta}/${nombreBug}: el archivo es demasiado grande.`);
  }
  const texto = readFileSync(ubicacion, 'utf8').replace(/\r\n?/g, '\n');
  try {
    return bugDe(texto, real);
  } catch (e) {
    const motivo = e instanceof ErrorBug ? e.message : String(e);
    throw new Error(`cpp/${ruta}/${nombreBug}: ${motivo}`);
  }
}

/** Rutas de todos los ejercicios (las carpetas con meta.json), ordenadas. */
export function listarEjercicios(raiz?: string): string[] {
  const base = carpetaCpp(raiz);
  if (!existsSync(base)) return [];
  const rutas: string[] = [];
  const carpetas = (dir: string) =>
    readdirSync(dir)
      .filter((n) => statSync(join(dir, n)).isDirectory())
      .sort();
  for (const materia of carpetas(base)) {
    for (const unidad of carpetas(join(base, materia))) {
      for (const ejercicio of carpetas(join(base, materia, unidad))) {
        if (existsSync(join(base, materia, unidad, ejercicio, 'meta.json'))) {
          rutas.push(`${materia}/${unidad}/${ejercicio}`);
        }
      }
    }
  }
  return rutas;
}
