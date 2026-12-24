// Ejercicios de R de Estadística: r/estadistica/<unidad>/<nombre>/ con
//   script.R    el código que se muestra y se descarga (lo ejecuta check:r)
//   salida.txt  la salida exacta que debe dar (sin warnings)
//   meta.json   título, nivel, enunciado y paquetes que usa (lista blanca)
//   *.csv       datos propios que lee el script (opcional)
//   *.qmd       plantilla de Quarto (opcional; se descarga, no se ejecuta)
// Lo usan scripts/check-r.ts y la ruta de descargas. Sin dependencias de Astro.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tieneCaracteresDeControl } from '../esquemas-contenido.ts';
import { NIVELES, RUTA_EJERCICIO_R } from './esquema-unidad.ts';

export const CARPETA_R = 'r';
export const ARCHIVOS_OBLIGATORIOS = ['script.R', 'salida.txt', 'meta.json'] as const;
/** Archivos extra permitidos: datos y plantillas, con nombre en minúsculas y guiones. */
export const ARCHIVO_EXTRA = /^[a-z0-9]+(-[a-z0-9]+)*\.(csv|qmd)$/;
/** Paquetes fuera de la instalación base que un ejercicio puede cargar. */
export const PAQUETES_PERMITIDOS = ['psych'] as const;
/** Paquetes de la instalación base (siempre disponibles). */
export const PAQUETES_BASE = [
  'base',
  'stats',
  'utils',
  'graphics',
  'grDevices',
  'methods',
] as const;
export const NIVELES_R = [...NIVELES, 'ejemplo'] as const;

export const TAMANOS_MAXIMOS: Readonly<Record<string, number>> = {
  'script.R': 20_000,
  'salida.txt': 64_000,
  'meta.json': 4_000,
  csv: 200_000,
  qmd: 40_000,
};

export interface MetaR {
  readonly titulo: string;
  readonly nivel: (typeof NIVELES_R)[number];
  readonly enunciado: string;
  readonly paquetes: readonly string[];
}

export function carpetaR(raiz = process.cwd()): string {
  return join(raiz, CARPETA_R);
}

/** Rutas «estadistica/<unidad>/<nombre>» de los ejercicios (carpetas con meta.json). */
export function listarEjerciciosR(raiz?: string): string[] {
  const base = join(carpetaR(raiz), 'estadistica');
  if (!existsSync(base)) return [];
  const carpetas = (dir: string) =>
    readdirSync(dir)
      .filter((n) => statSync(join(dir, n)).isDirectory())
      .sort();
  const rutas: string[] = [];
  for (const unidad of carpetas(base)) {
    for (const nombre of carpetas(join(base, unidad))) {
      if (existsSync(join(base, unidad, nombre, 'meta.json'))) {
        rutas.push(`estadistica/${unidad}/${nombre}`);
      }
    }
  }
  return rutas;
}

/**
 * Generador de los datos sintéticos de una unidad: r/estadistica/<unidad>/_datos/generar.R
 * (con su semilla). check:r lo ejecuta y exige que cada CSV de los ejercicios de esa
 * unidad sea idéntico a lo que genera. La carpeta no es un ejercicio (no tiene meta.json).
 */
export const CARPETA_DATOS = '_datos';
export const GENERADOR = 'generar.R';

/** Unidades («estadistica/1-1») que tienen carpeta de datos. */
export function listarUnidadesConDatos(raiz?: string): string[] {
  const base = join(carpetaR(raiz), 'estadistica');
  if (!existsSync(base)) return [];
  return readdirSync(base)
    .filter((u) => existsSync(join(base, u, CARPETA_DATOS)))
    .sort()
    .map((u) => `estadistica/${u}`);
}

/** CSV de los ejercicios de una unidad: nombre → rutas de los ejercicios que lo traen. */
export function csvDeLaUnidad(unidad: string, raiz?: string): Map<string, string[]> {
  const csv = new Map<string, string[]>();
  for (const ejercicio of listarEjerciciosR(raiz).filter((e) => e.startsWith(`${unidad}/`))) {
    for (const nombre of archivosDescargables(ejercicio, raiz).filter((n) => n.endsWith('.csv'))) {
      csv.set(nombre, [...(csv.get(nombre) ?? []), ejercicio]);
    }
  }
  return csv;
}

/** Revisa la carpeta de datos: solo generar.R, con tamaño acotado y sin caracteres raros. */
export function revisarCarpetaDatos(unidad: string, raiz?: string): string[] {
  const dir = join(carpetaR(raiz), unidad, CARPETA_DATOS);
  const errores: string[] = [];
  const archivos = readdirSync(dir);
  for (const nombre of archivos) {
    if (nombre !== GENERADOR) errores.push(`${CARPETA_DATOS}: archivo no permitido «${nombre}».`);
  }
  if (!archivos.includes(GENERADOR)) return [...errores, `${CARPETA_DATOS}: falta ${GENERADOR}.`];
  const camino = join(dir, GENERADOR);
  if (statSync(camino).size > 20_000)
    errores.push(`${CARPETA_DATOS}/${GENERADOR} es demasiado grande.`);
  const texto = readFileSync(camino, 'utf8');
  if (tieneCaracteresDeControl(texto.replace(/[\n\r\t]/g, ''))) {
    errores.push(`${CARPETA_DATOS}/${GENERADOR} tiene caracteres de control o invisibles.`);
  }
  if (!/\bset\.seed\s*\(\s*\d+\s*\)/.test(texto)) {
    errores.push(`${CARPETA_DATOS}/${GENERADOR} debe fijar la semilla con set.seed(<número>).`);
  }
  return errores;
}

/** Archivos que se publican para descargar: el script, los datos y las plantillas. */
export function archivosDescargables(ruta: string, raiz?: string): string[] {
  return readdirSync(join(carpetaR(raiz), ruta))
    .filter((n) => n === 'script.R' || ARCHIVO_EXTRA.test(n))
    .sort();
}

function textoCorto(valor: unknown, maximo: number, campo: string, errores: string[]): string {
  if (typeof valor !== 'string' || valor.trim() === '' || valor.length > maximo) {
    errores.push(`meta.json: «${campo}» debe ser un texto de 1 a ${String(maximo)} caracteres.`);
    return '';
  }
  if (tieneCaracteresDeControl(valor) || valor.includes('[COMPLETAR')) {
    errores.push(`meta.json: «${campo}» tiene caracteres de control o un dato pendiente.`);
  }
  return valor.trim();
}

/** Lee y valida meta.json (lista blanca de campos). Devuelve los errores encontrados. */
export function validarMetaR(datos: unknown): { meta?: MetaR; errores: string[] } {
  const errores: string[] = [];
  if (typeof datos !== 'object' || datos === null || Array.isArray(datos)) {
    return { errores: ['meta.json: debe ser un objeto.'] };
  }
  const objeto = datos as Record<string, unknown>;
  const sobran = Object.keys(objeto).filter(
    (k) => !['titulo', 'nivel', 'enunciado', 'paquetes'].includes(k),
  );
  if (sobran.length > 0) errores.push(`meta.json: campos desconocidos ${sobran.join(', ')}.`);
  const titulo = textoCorto(objeto['titulo'], 80, 'titulo', errores);
  const enunciado = textoCorto(objeto['enunciado'], 600, 'enunciado', errores);
  const nivel = objeto['nivel'];
  if (typeof nivel !== 'string' || !(NIVELES_R as readonly string[]).includes(nivel)) {
    errores.push(`meta.json: «nivel» es uno de ${NIVELES_R.join(', ')}.`);
  }
  const paquetes = objeto['paquetes'] ?? [];
  if (
    !Array.isArray(paquetes) ||
    paquetes.some((p) => !(PAQUETES_PERMITIDOS as readonly unknown[]).includes(p))
  ) {
    errores.push(`meta.json: «paquetes» solo admite ${PAQUETES_PERMITIDOS.join(', ')}.`);
  }
  if (errores.length > 0) return { errores };
  return {
    meta: {
      titulo,
      enunciado,
      nivel: nivel as MetaR['nivel'],
      paquetes: paquetes as string[],
    },
    errores,
  };
}

/** Lee y valida el meta.json de un ejercicio que existe; un error detiene el build. */
export function leerMetaR(ruta: string, raiz?: string): MetaR {
  if (!RUTA_EJERCICIO_R.test(ruta) || !listarEjerciciosR(raiz).includes(ruta)) {
    throw new Error(`No existe el ejercicio de R «${ruta}».`);
  }
  let datos: unknown;
  try {
    datos = JSON.parse(readFileSync(join(carpetaR(raiz), ruta, 'meta.json'), 'utf8'));
  } catch {
    throw new Error(`${ruta}: meta.json no es JSON válido.`);
  }
  const { meta, errores } = validarMetaR(datos);
  if (meta === undefined) throw new Error(`${ruta}: ${errores.join(' ')}`);
  return meta;
}

/**
 * Llamadas que un script de ejercicio no puede hacer: red, sistema, instalar
 * paquetes, cambiar de carpeta, borrar archivos o ejecutar texto como código.
 * check:r ya corre en una carpeta temporal; esto es la segunda barrera.
 */
export const LLAMADAS_PROHIBIDAS: readonly [RegExp, string][] = [
  [/\binstall\.packages\s*\(|\bremove\.packages\s*\(|\bupdate\.packages\s*\(/, 'instalar paquetes'],
  [/\b(download\.file|url|curl\w*|socketConnection|httr?\w*)\s*\(|["']https?:\/\//, 'usar la red'],
  [/\b(system2?|shell(\.exec)?|Sys\.setenv|Sys\.unsetenv|pipe)\s*\(/, 'llamar al sistema'],
  [
    /\b(setwd|source|sys\.source|dyn\.load|library\.dynam)\s*\(/,
    'cambiar de carpeta o cargar código',
  ],
  [/\b(unlink|file\.remove|file\.rename|file\.copy|dir\.create)\s*\(/, 'tocar archivos'],
  [/\b(eval|evalq|parse|str2lang|str2expression)\s*\(/, 'ejecutar texto como código'],
  [/\b(Sys\.getenv|Sys\.info)\s*\(/, 'leer el entorno'],
];

/** Revisión estática de un script.R: llamadas prohibidas y paquetes fuera de la lista. */
export function revisarScriptR(texto: string, paquetes: readonly string[]): string[] {
  const errores: string[] = [];
  const permitidos = new Set<string>([...PAQUETES_BASE, ...paquetes]);
  texto.split('\n').forEach((linea, i) => {
    const codigo = linea.replace(/#.*$/, '');
    const donde = `script.R:${String(i + 1)}`;
    for (const [patron, motivo] of LLAMADAS_PROHIBIDAS) {
      if (patron.test(codigo)) errores.push(`${donde}: no se permite ${motivo}.`);
    }
    for (const m of codigo.matchAll(
      /\b(?:library|require|requireNamespace)\s*\(\s*["']?([\w.]+)/g,
    )) {
      const paquete = m[1] ?? '';
      if (!permitidos.has(paquete)) errores.push(`${donde}: paquete no declarado «${paquete}».`);
    }
    for (const m of codigo.matchAll(/\b([\w.]+):::?/g)) {
      const paquete = m[1] ?? '';
      if (!permitidos.has(paquete)) errores.push(`${donde}: paquete no declarado «${paquete}».`);
    }
    if (codigo.includes(':::')) errores.push(`${donde}: no se permite «:::» (funciones internas).`);
  });
  return errores;
}

/** Revisa los archivos de la carpeta de un ejercicio (nombres, tamaños, texto). */
export function revisarCarpetaR(ruta: string, raiz?: string): string[] {
  const errores: string[] = [];
  if (!RUTA_EJERCICIO_R.test(ruta)) errores.push(`ruta inválida «${ruta}».`);
  const dir = join(carpetaR(raiz), ruta);
  const archivos = readdirSync(dir);
  for (const obligatorio of ARCHIVOS_OBLIGATORIOS) {
    if (!archivos.includes(obligatorio)) errores.push(`falta ${obligatorio}.`);
  }
  for (const nombre of archivos) {
    const fijo = (ARCHIVOS_OBLIGATORIOS as readonly string[]).includes(nombre);
    if (!fijo && !ARCHIVO_EXTRA.test(nombre)) {
      errores.push(`archivo no permitido «${nombre}».`);
      continue;
    }
    const tope = TAMANOS_MAXIMOS[fijo ? nombre : (nombre.split('.').pop() ?? '')] ?? 0;
    const camino = join(dir, nombre);
    if (!statSync(camino).isFile()) {
      errores.push(`«${nombre}» no es un archivo.`);
      continue;
    }
    if (statSync(camino).size > tope) errores.push(`«${nombre}» supera ${String(tope)} bytes.`);
    const texto = readFileSync(camino, 'utf8');
    if (texto.includes('�')) errores.push(`«${nombre}» no está en UTF-8.`);
    if (tieneCaracteresDeControl(texto.replace(/[\n\r\t]/g, ''))) {
      errores.push(`«${nombre}» tiene caracteres de control o invisibles.`);
    }
    // check-publish solo revisa archivos de texto conocidos: .R, .csv y .qmd, aquí.
    if (texto.includes('[COMPLETAR')) errores.push(`«${nombre}» tiene un dato pendiente.`);
  }
  return errores;
}
