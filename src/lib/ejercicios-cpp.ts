// Acceso a los ejercicios de C++ (cpp/<materia>/<unidad>/<ejercicio>/) en el
// build, en los tests y en check-cpp. Una sola fuente: el código que se muestra
// es el archivo que se compila y se prueba.
//
// Las rutas se validan con lista blanca y se comprueba que no salgan de cpp/:
// un componente MDX con una ruta mal escrita (o con «..») detiene el build.

import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { esquemaMetaEjercicio, type MetaEjercicio } from './meta-ejercicio.ts';

/** «estructura-de-datos/00-bases/nodo-cadena». */
const RUTA_EJERCICIO = /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*){2}$/;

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
