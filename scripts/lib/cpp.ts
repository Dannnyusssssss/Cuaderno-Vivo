// Compila y prueba un ejercicio de C++ (lo usa scripts/check-cpp.ts y lo
// prueban los tests). Reglas:
//   - solo código de la carpeta cpp/ del proyecto, con los archivos que lista
//     su meta.json (ni uno más, ni uno menos);
//   - execFile sin shell y con argumentos fijos; el compilador sale de una
//     lista blanca, nunca de un texto libre;
//   - carpeta temporal fuera del repo que se borra al terminar;
//   - tiempo máximo por compilación y por caso;
//   - compila también la vista con corchetes (src/lib/notacion-cpp.ts) y
//     exige la misma salida en cada caso;
//   - falla ante cualquier warning (se compilan como errores), error,
//     diferencia en la salida o, con sanitizers, fuga o acceso inválido;
//   - los mensajes no muestran rutas personales ni variables de entorno.

import { execFileSync } from 'node:child_process';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  archivoBug,
  archivoHuecos,
  carpetaEjercicio,
  comprobarDeclaraciones,
  FALLOS,
  fallosDe,
  leerBugDe,
  leerHuecosDe,
  leerMeta,
  tieneHuecos,
} from '../../src/lib/ejercicios-cpp.ts';
import { aCorchetes, ErrorNotacion } from '../../src/lib/notacion-cpp.ts';

export const COMPILADORES = ['g++', 'clang++', 'cl'] as const;
export type Compilador = (typeof COMPILADORES)[number];

/** Banderas de g++ y clang++ (las mismas que cpp/compile_flags.txt, comprobado por test). */
export const BANDERAS_GCC = ['-std=c++11', '-Wall', '-Wextra', '-Wpedantic', '-Werror'] as const;
/** Con CHECK_CPP_SANITIZERS=1 (en el CI, Linux): fugas, accesos inválidos y comportamiento indefinido. */
export const BANDERAS_SANITIZERS = [
  '-fsanitize=address,undefined',
  '-fno-omit-frame-pointer',
  '-fno-sanitize-recover=all',
] as const;
/** MSVC: C++14 es el mínimo que acepta; /utf-8 para leer los comentarios con tildes. */
export const BANDERAS_MSVC = [
  '/nologo',
  '/std:c++14',
  '/W4',
  '/WX',
  '/permissive-',
  '/EHsc',
  '/utf-8',
] as const;

export const TIEMPO_COMPILACION_MS = 120_000;
export const TIEMPO_CASO_MS = 5_000;
const SALIDA_MAXIMA = 1024 * 1024;

export function esCompilador(valor: string): valor is Compilador {
  return (COMPILADORES as readonly string[]).includes(valor);
}

/**
 * Elige el compilador: el de CXX si está en la lista blanca, si no g++ y, si no
 * hay, cl (desde «Developer PowerShell for VS»). Devuelve un error legible si
 * no hay ninguno o si CXX pide uno que no está permitido.
 */
export function elegirCompilador(
  cxx: string | undefined,
  disponible: (c: Compilador) => boolean,
): Compilador | Error {
  if (cxx !== undefined && cxx !== '') {
    if (!esCompilador(cxx)) {
      return new Error(`CXX solo admite ${COMPILADORES.join(', ')} (sin rutas ni opciones).`);
    }
    return disponible(cxx) ? cxx : new Error(`CXX pide ${cxx}, pero no se encontró.`);
  }
  for (const candidato of ['g++', 'cl'] as const) {
    if (disponible(candidato)) return candidato;
  }
  return new Error(
    'No se encontró g++ ni cl. Instala g++ (MinGW-w64) o abre «Developer PowerShell for VS».',
  );
}

/** ¿El compilador responde? (sin shell; `cl` sin argumentos solo imprime su ayuda). */
export function compiladorDisponible(compilador: Compilador): boolean {
  try {
    execFileSync(compilador, compilador === 'cl' ? [] : ['--version'], {
      stdio: 'ignore',
      timeout: 15_000,
      windowsHide: true,
      // En Windows se busca primero en la carpeta actual: una vacía, no el repo.
      cwd: tmpdir(),
    });
    return true;
  } catch {
    return false;
  }
}

/** Argumentos para compilar las fuentes en un ejecutable dentro de `temporal`. */
export function argumentosCompilacion(
  compilador: Compilador,
  fuentes: readonly string[],
  ejecutable: string,
  temporal: string,
  sanitizers: boolean,
): string[] {
  if (compilador === 'cl') {
    return [...BANDERAS_MSVC, `/Fe:${ejecutable}`, `/Fo:${temporal}\\`, ...fuentes];
  }
  return [
    ...BANDERAS_GCC,
    ...(sanitizers ? BANDERAS_SANITIZERS : []),
    '-o',
    ejecutable,
    ...fuentes,
  ];
}

export function normalizarSalida(texto: string): string {
  return texto.replace(/\r\n?/g, '\n');
}

const recortar = (texto: string, maximo = 80) =>
  texto.length > maximo ? `${texto.slice(0, maximo)}…` : texto;

/** Primera línea distinta entre la salida esperada y la obtenida, o undefined. */
export function primeraDiferencia(esperada: string, obtenida: string): string | undefined {
  if (esperada === obtenida) return undefined;
  const a = esperada.split('\n');
  const b = obtenida.split('\n');
  const total = Math.max(a.length, b.length);
  for (let i = 0; i < total; i += 1) {
    const esperadaLinea = a[i];
    const obtenidaLinea = b[i];
    if (esperadaLinea !== obtenidaLinea) {
      // Columna del primer carácter distinto y una ventana de texto alrededor.
      let columna = 0;
      const x = esperadaLinea ?? '';
      const y = obtenidaLinea ?? '';
      while (columna < x.length && columna < y.length && x[columna] === y[columna]) columna += 1;
      const desde = Math.max(0, columna - 25);
      const ventana = (l: string | undefined) => {
        if (l === undefined) return '(fin de la salida)';
        const trozo = l.slice(desde, columna + 25);
        return JSON.stringify(
          `${desde > 0 ? '…' : ''}${trozo}${columna + 25 < l.length ? '…' : ''}`,
        );
      };
      return `línea ${String(i + 1)}, columna ${String(columna + 1)}: se esperaba ${ventana(esperadaLinea)} y salió ${ventana(obtenidaLinea)}`;
    }
  }
  return 'difieren (espacios al final)';
}

/** Quita rutas personales de un mensaje del compilador o del programa. */
export function sanear(texto: string, rutas: readonly [string, string][]): string {
  let limpio = texto;
  for (const [ruta, reemplazo] of rutas) {
    if (ruta === '') continue;
    for (const variante of new Set([
      ruta,
      ruta.replaceAll('\\', '/'),
      ruta.replaceAll('/', '\\'),
    ])) {
      limpio = limpio.split(variante).join(reemplazo);
    }
  }
  return limpio;
}

export interface ErrorDeProceso {
  readonly status?: number | null;
  readonly signal?: string | null;
  readonly code?: string;
  readonly stdout?: string | Buffer;
  readonly stderr?: string | Buffer;
}

const comoTexto = (valor: string | Buffer | undefined) =>
  valor === undefined ? '' : typeof valor === 'string' ? valor : valor.toString('utf8');

export interface OpcionesVerificacion {
  readonly compilador: Compilador;
  readonly sanitizers: boolean;
  /** Raíz del proyecto (la que contiene cpp/). */
  readonly raiz: string;
  readonly tiempoCasoMs?: number;
  /** Conversor a corchetes; solo los tests lo cambian (para forzar fallos). */
  readonly convertir?: (texto: string) => string;
}

export interface ResultadoEjercicio {
  readonly ruta: string;
  readonly casos: number;
  readonly errores: readonly string[];
  /** Problemas que no invalidan el ejercicio (p. ej. no se pudo borrar el temporal). */
  readonly avisos: readonly string[];
  /**
   * Vista con corchetes: «sin-cambios» si el código no usa `*(a + i)`;
   * «misma-salida» si compiló y dio la misma salida en todos los casos; null si
   * no se llegó a probar o falló (el motivo está en `errores`).
   */
  readonly corchetes: 'sin-cambios' | 'misma-salida' | null;
}

interface CasoCargado {
  readonly id: string;
  readonly entrada: string;
  readonly esperada: string;
}

interface ContextoPrueba {
  readonly compilador: Compilador;
  readonly sanitizers: boolean;
  readonly tiempoCaso: number;
  readonly rutasPrivadas: readonly [string, string][];
  readonly casos: readonly CasoCargado[];
}

const nombreEjecutable = (compilador: Compilador) =>
  compilador === 'cl' ? 'programa.exe' : 'programa';

/** Compila las fuentes en `carpeta` (temporal propia). Devuelve el error o undefined. */
function compilar(
  contexto: ContextoPrueba,
  fuentes: readonly string[],
  carpeta: string,
): string | undefined {
  const { compilador, sanitizers, rutasPrivadas } = contexto;
  const ejecutable = join(carpeta, nombreEjecutable(compilador));
  try {
    execFileSync(
      compilador,
      argumentosCompilacion(compilador, fuentes, ejecutable, carpeta, sanitizers),
      {
        cwd: carpeta,
        encoding: 'utf8',
        stdio: 'pipe',
        timeout: TIEMPO_COMPILACION_MS,
        maxBuffer: SALIDA_MAXIMA,
        windowsHide: true,
      },
    );
    return undefined;
  } catch (error) {
    const e = error as ErrorDeProceso;
    const detalle = sanear(`${comoTexto(e.stdout)}${comoTexto(e.stderr)}`.trim(), rutasPrivadas);
    return `no compila sin warnings (${compilador}):\n${recortar(detalle, 4000)}`;
  }
}

/** Corre cada caso con el ejecutable de `carpeta`. Devuelve los errores. */
function correrCasos(contexto: ContextoPrueba, carpeta: string): string[] {
  const { compilador, sanitizers, tiempoCaso, rutasPrivadas } = contexto;
  const ejecutable = join(carpeta, nombreEjecutable(compilador));
  const entorno = sanitizers
    ? {
        ...process.env,
        ASAN_OPTIONS: 'detect_leaks=1',
        UBSAN_OPTIONS: 'print_stacktrace=1:halt_on_error=1',
      }
    : process.env;
  const errores: string[] = [];
  for (const [k, caso] of contexto.casos.entries()) {
    // Los ejercicios con archivos (2.2) escriben solo en su carpeta de trabajo, y
    // cada caso tiene la suya, nueva y vacía: lo que deja un caso no lo ve el
    // siguiente. El nombre sale del número del caso, nunca de un texto de meta.json.
    const trabajo = join(carpeta, `trabajo-${String(k + 1)}`);
    try {
      // Sin `recursive`: si ya existiera, falla (no se reutiliza una carpeta con restos).
      mkdirSync(trabajo);
    } catch {
      errores.push(`caso ${caso.id}: no se pudo crear su carpeta de trabajo (<tmp>).`);
      continue;
    }
    let obtenida: string;
    try {
      obtenida = execFileSync(ejecutable, [], {
        cwd: trabajo,
        input: caso.entrada,
        encoding: 'utf8',
        stdio: 'pipe',
        timeout: tiempoCaso,
        maxBuffer: SALIDA_MAXIMA,
        windowsHide: true,
        env: entorno,
      });
    } catch (error) {
      errores.push(describirFallo(error as ErrorDeProceso, caso.id, tiempoCaso, rutasPrivadas));
      continue;
    }
    const diferencia = primeraDiferencia(caso.esperada, normalizarSalida(obtenida));
    if (diferencia !== undefined) errores.push(`caso ${caso.id}: ${diferencia}.`);
  }
  return errores;
}

/** Los .h que lista meta.json y ningún .cpp incluye: se mostrarían sin compilarse. */
export function cabecerasSinIncluir(
  archivos: readonly string[],
  leer: (archivo: string) => string,
): string[] {
  const incluidas = new Set<string>();
  for (const fuente of archivos.filter((a) => a.endsWith('.cpp'))) {
    for (const linea of leer(fuente).split('\n')) {
      const incluida = /^\s*#\s*include\s*"([^"]+)"/.exec(linea)?.[1];
      if (incluida !== undefined) incluidas.add(incluida);
    }
  }
  return archivos.filter((a) => a.endsWith('.h') && !incluidas.has(a));
}

/** Comprueba que la carpeta tenga exactamente los archivos y casos de meta.json. */
function revisarArchivos(
  carpeta: string,
  archivos: readonly string[],
  casos: readonly string[],
): string[] {
  const errores: string[] = [];
  // Cada archivo puede tener su archivo de huecos (<archivo>.huecos) y hasta dos
  // versiones con un fallo para «Encuentra el bug» (<archivo>.bug y <archivo>.bug2);
  // ninguno se compila.
  const esperados = new Set([
    ...archivos,
    ...archivos.map(archivoHuecos),
    ...archivos.flatMap((a) => FALLOS.map((f) => archivoBug(a, f))),
    'meta.json',
    'casos',
  ]);
  const presentes = readdirSync(carpeta);
  for (const nombre of presentes) {
    if (!esperados.has(nombre)) {
      errores.push(`«${nombre}» no está en la lista de archivos de meta.json.`);
    } else if (lstatSync(join(carpeta, nombre)).isSymbolicLink()) {
      // Un enlace simbólico podría apuntar fuera de cpp/.
      errores.push(`«${nombre}» es un enlace simbólico: los ejercicios usan archivos propios.`);
    }
  }
  for (const nombre of archivos) {
    if (!presentes.includes(nombre)) errores.push(`falta «${nombre}».`);
  }
  const carpetaCasos = join(carpeta, 'casos');
  if (existsSync(carpetaCasos) && !lstatSync(carpetaCasos).isDirectory()) {
    return [...errores, '«casos» debe ser una carpeta.'];
  }
  const enCasos = existsSync(carpetaCasos) ? readdirSync(carpetaCasos) : [];
  const esperadosCasos = new Set(casos.flatMap((id) => [`${id}.entrada.txt`, `${id}.salida.txt`]));
  for (const nombre of enCasos) {
    if (!esperadosCasos.has(nombre)) {
      errores.push(`casos/${nombre} no corresponde a ningún caso de meta.json.`);
    } else if (lstatSync(join(carpetaCasos, nombre)).isSymbolicLink()) {
      errores.push(`casos/${nombre} es un enlace simbólico.`);
    }
  }
  for (const nombre of esperadosCasos) {
    if (!enCasos.includes(nombre)) errores.push(`falta casos/${nombre}.`);
  }
  return errores;
}

/**
 * Borra la carpeta temporal. En Windows el ejecutable puede seguir bloqueado
 * un momento (recién terminado, o revisado por el antivirus): se reintenta y,
 * si aun así falla, se avisa sin la ruta.
 */
function borrarTemporal(temporal: string): string[] {
  try {
    rmSync(temporal, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    return [];
  } catch {
    return ['no se pudo borrar la carpeta temporal (<tmp>); el sistema la limpiará.'];
  }
}

const textoDeError = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Mensaje para un caso cuyo programa no terminó bien. */
export function describirFallo(
  e: ErrorDeProceso,
  id: string,
  tiempoCaso: number,
  rutasPrivadas: readonly [string, string][],
): string {
  const detalle = sanear(comoTexto(e.stderr).trim(), rutasPrivadas);
  const conDetalle = detalle === '' ? '.' : `:\n${recortar(detalle, 4000)}`;
  if (e.code === 'ETIMEDOUT') {
    return `caso ${id}: tardó más de ${String(tiempoCaso / 1000)} s (¿ciclo infinito o espera más entrada?).`;
  }
  if (e.code === 'ENOBUFS') {
    return `caso ${id}: la salida pasa de 1 MiB (¿un ciclo que imprime sin parar?).`;
  }
  if (e.signal !== null && e.signal !== undefined) {
    // Por ejemplo SIGSEGV o SIGABRT: un puntero inválido o un doble delete.
    return `caso ${id}: el programa terminó por ${e.signal}${conDetalle}`;
  }
  return `caso ${id}: terminó con código ${String(e.status)}${conDetalle}`;
}

/** Compila un ejercicio y corre sus casos. Nunca lanza: devuelve los errores. */
export function verificarEjercicio(
  ruta: string,
  opciones: OpcionesVerificacion,
): ResultadoEjercicio {
  const { compilador, sanitizers, raiz } = opciones;
  const tiempoCaso = opciones.tiempoCasoMs ?? TIEMPO_CASO_MS;
  const avisos: string[] = [];
  let meta;
  let carpeta: string;
  try {
    carpeta = carpetaEjercicio(ruta, raiz);
    meta = leerMeta(ruta, raiz);
  } catch (error) {
    return { ruta, casos: 0, errores: [textoDeError(error)], avisos, corchetes: null };
  }

  let errores: string[];
  try {
    errores = revisarArchivos(
      carpeta,
      meta.archivos,
      meta.casos.map((c) => c.id),
    );
    if (errores.length === 0) {
      const leer = (archivo: string) => readFileSync(join(carpeta, archivo), 'utf8');
      for (const h of cabecerasSinIncluir(meta.archivos, leer)) {
        errores.push(`ningún .cpp incluye «${h}»: se mostraría sin compilarse.`);
      }
      // El diagrama (o su ausencia, sin clases) y el núcleo de examen, contra los .h.
      try {
        comprobarDeclaraciones(ruta, raiz);
      } catch (error) {
        errores.push(textoDeError(error).replace(`cpp/${ruta}: `, ''));
      }
      // Los huecos deben ser el archivo real con marcas (lo que se practica es lo que se compila).
      for (const archivo of meta.archivos.filter((a) => tieneHuecos(ruta, a, raiz))) {
        try {
          leerHuecosDe(ruta, archivo, raiz);
        } catch (error) {
          errores.push(textoDeError(error).replace(`cpp/${ruta}/`, ''));
        }
      }
      // Cada .bug (y .bug2) es el archivo real con una sola línea cambiada y marcada.
      for (const archivo of meta.archivos) {
        for (const fallo of fallosDe(ruta, archivo, raiz)) {
          try {
            leerBugDe(ruta, archivo, raiz, fallo);
          } catch (error) {
            errores.push(textoDeError(error).replace(`cpp/${ruta}/`, ''));
          }
        }
      }
    }
  } catch (error) {
    const privadas: [string, string][] = [
      [carpeta, `cpp/${ruta}`],
      [raiz, '.'],
      [homedir(), '~'],
    ];
    errores = [`no se pudo revisar la carpeta: ${sanear(textoDeError(error), privadas)}`];
  }
  if (errores.length > 0) return { ruta, casos: 0, errores, avisos, corchetes: null };

  // Los casos se leen antes de crear la carpeta temporal (revisarArchivos ya
  // comprobó que existen), así un error de lectura no la deja sin borrar.
  const casos = meta.casos.map((caso) => ({
    id: caso.id,
    entrada: readFileSync(join(carpeta, 'casos', `${caso.id}.entrada.txt`), 'utf8'),
    esperada: normalizarSalida(
      readFileSync(join(carpeta, 'casos', `${caso.id}.salida.txt`), 'utf8'),
    ),
  }));
  const temporal = mkdtempSync(join(tmpdir(), 'cuaderno-cpp-'));
  const rutasPrivadas: [string, string][] = [
    [temporal, '<tmp>'],
    [carpeta, `cpp/${ruta}`],
    [raiz, '.'],
    [homedir(), '~'],
  ];
  const contexto: ContextoPrueba = { compilador, sanitizers, tiempoCaso, rutasPrivadas, casos };
  try {
    // 1) El código tal cual, con la notación *(a + i).
    const punteros = join(temporal, 'punteros');
    mkdirSync(punteros);
    const fuentes = meta.archivos.filter((a) => a.endsWith('.cpp')).map((a) => join(carpeta, a));
    const fallo = compilar(contexto, fuentes, punteros);
    if (fallo !== undefined) return { ruta, casos: 0, errores: [fallo], avisos, corchetes: null };
    errores.push(...correrCasos(contexto, punteros));
    if (errores.length > 0) {
      return { ruta, casos: meta.casos.length, errores, avisos, corchetes: null };
    }

    // 2) La vista con corchetes que muestra el sitio: misma compilación, misma salida.
    const convertir = opciones.convertir ?? aCorchetes;
    const convertidos = new Map<string, string>();
    let cambia = false;
    try {
      for (const archivo of meta.archivos) {
        const texto = readFileSync(join(carpeta, archivo), 'utf8');
        const convertido = convertir(texto);
        cambia ||= convertido !== texto;
        convertidos.set(archivo, convertido);
      }
    } catch (error) {
      const motivo = error instanceof ErrorNotacion ? error.message : textoDeError(error);
      return {
        ruta,
        casos: meta.casos.length,
        errores: [`vista con corchetes: ${sanear(motivo, rutasPrivadas)}`],
        avisos,
        corchetes: null,
      };
    }
    if (!cambia)
      return { ruta, casos: meta.casos.length, errores, avisos, corchetes: 'sin-cambios' };

    const corchetes = join(temporal, 'corchetes');
    mkdirSync(corchetes);
    for (const [archivo, texto] of convertidos) writeFileSync(join(corchetes, archivo), texto);
    const fuentesCorchetes = meta.archivos
      .filter((a) => a.endsWith('.cpp'))
      .map((a) => join(corchetes, a));
    const falloCorchetes = compilar(contexto, fuentesCorchetes, corchetes);
    if (falloCorchetes !== undefined) {
      errores.push(`con corchetes: ${falloCorchetes}`);
    } else {
      errores.push(...correrCasos(contexto, corchetes).map((e) => `con corchetes: ${e}`));
    }
    return {
      ruta,
      casos: meta.casos.length,
      errores,
      avisos,
      corchetes: errores.length === 0 ? 'misma-salida' : null,
    };
  } finally {
    avisos.push(...borrarTemporal(temporal));
  }
}
