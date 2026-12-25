// Ejecución de R para check:r: localizar Rscript, correr un ejercicio en una
// carpeta temporal (con los warnings convertidos en errores) y comparar su
// salida, y la prueba diferencial del motor de Estadística contra R.
// Nunca instala paquetes ni usa la red: los scripts pasan antes la revisión
// estática de src/lib/estadistica/ejercicios-r.ts.

import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import * as motor from '../../src/engines/estadistica/index.ts';
import { EXPRESIONES_R, codigoR, resumirMuestra } from '../../src/lib/estadistica/calculadora.ts';
import {
  CATALOGO,
  DISTRIBUCIONES,
  type NombreDistribucion,
} from '../../src/lib/estadistica/distribuciones.ts';
import { literal } from '../../src/lib/estadistica/entrada-datos.ts';
import {
  EVENTOS,
  calcular,
  codigoExplorador,
  type Consulta,
} from '../../src/lib/estadistica/explorador.ts';
import {
  CARPETA_DATOS,
  GENERADOR,
  archivosDescargables,
  carpetaR,
  csvDeLaUnidad,
  revisarCarpetaDatos,
  revisarCarpetaR,
  revisarScriptR,
  validarMetaR,
} from '../../src/lib/estadistica/ejercicios-r.ts';

export const TIEMPO_SCRIPT_MS = 60_000;
export const SALIDA_MAXIMA = 1_000_000;
const NOMBRE_RSCRIPT = /^Rscript(\.exe)?$/i;

/** Rscript a usar: RSCRIPT (si es un Rscript que existe), el del PATH o el de Windows más nuevo. */
export function localizarRscript(entorno: NodeJS.ProcessEnv = process.env): string | Error {
  const elegido = entorno['RSCRIPT'];
  if (elegido !== undefined && elegido !== '') {
    if (!NOMBRE_RSCRIPT.test(basename(elegido)) || !existsSync(elegido)) {
      return new Error(
        `RSCRIPT debe ser la ruta de un Rscript que exista (recibido «${elegido}»).`,
      );
    }
    return elegido;
  }
  try {
    execFileSync('Rscript', ['--version'], { stdio: 'ignore', timeout: 15_000 });
    return 'Rscript';
  } catch {
    // Sin Rscript en el PATH: se prueba la instalación por defecto de Windows.
  }
  const base = 'C:\\Program Files\\R';
  if (existsSync(base)) {
    const versiones = readdirSync(base)
      .filter((n) => /^R-\d+\.\d+\.\d+$/.test(n))
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    const ultima = versiones.at(-1);
    if (ultima !== undefined) {
      const ruta = join(base, ultima, 'bin', 'Rscript.exe');
      if (existsSync(ruta)) return ruta;
    }
  }
  return new Error('no se encontró Rscript (instala R o define RSCRIPT con su ruta).');
}

/** Salida normalizada para comparar: finales de línea LF y sin espacios al final. */
export function normalizarSalida(texto: string): string {
  return texto
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .trimEnd();
}

/** Primera línea distinta entre la salida esperada y la obtenida (o null si coinciden). */
export function primeraDiferencia(esperada: string, obtenida: string): string | null {
  const a = normalizarSalida(esperada).split('\n');
  const b = normalizarSalida(obtenida).split('\n');
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if (a[i] !== b[i]) {
      return `línea ${String(i + 1)}: esperada «${a[i] ?? '(nada)'}», obtenida «${b[i] ?? '(nada)'}»`;
    }
  }
  return null;
}

interface Ejecucion {
  readonly ok: boolean;
  readonly salida: string;
  readonly error: string;
}

/** Corre un archivo .R con Rscript --vanilla en `carpeta`. */
export function ejecutarR(rscript: string, carpeta: string, archivo: string): Ejecucion {
  try {
    const salida = execFileSync(rscript, ['--vanilla', archivo], {
      cwd: carpeta,
      encoding: 'utf8',
      timeout: TIEMPO_SCRIPT_MS,
      maxBuffer: SALIDA_MAXIMA,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    return { ok: true, salida, error: '' };
  } catch (e) {
    const fallo = e as { stdout?: string; stderr?: string; message?: string };
    return {
      ok: false,
      salida: fallo.stdout ?? '',
      error: (fallo.stderr ?? fallo.message ?? 'error desconocido').trim(),
    };
  }
}

function conTemporal<T>(prefijo: string, trabajo: (carpeta: string) => T): T {
  const carpeta = mkdtempSync(join(tmpdir(), prefijo));
  try {
    return trabajo(carpeta);
  } finally {
    rmSync(carpeta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

/**
 * Verifica un ejercicio: carpeta y meta.json válidos, script sin llamadas
 * prohibidas, ejecución sin errores ni warnings (options(warn = 2)) y salida
 * idéntica a salida.txt.
 */
export function verificarEjercicioR(ruta: string, rscript: string, raiz?: string): string[] {
  const errores = revisarCarpetaR(ruta, raiz);
  if (errores.length > 0) return errores;
  const dir = join(carpetaR(raiz), ruta);
  let datosMeta: unknown;
  try {
    datosMeta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
  } catch {
    return ['meta.json no es JSON válido.'];
  }
  const { meta, errores: deMeta } = validarMetaR(datosMeta);
  if (meta === undefined) return deMeta;
  const script = readFileSync(join(dir, 'script.R'), 'utf8');
  const estaticos = revisarScriptR(script, meta.paquetes);
  if (estaticos.length > 0) return estaticos;

  return conTemporal('cuaderno-r-', (temporal) => {
    for (const nombre of archivosDescargables(ruta, raiz)) {
      if (nombre !== 'script.R') copyFileSync(join(dir, nombre), join(temporal, nombre));
    }
    writeFileSync(join(temporal, 'ejecutar.R'), `options(warn = 2)\n${script}`);
    const resultado = ejecutarR(rscript, temporal, 'ejecutar.R');
    if (!resultado.ok) return [`R terminó con error (o un warning):\n${resultado.error}`];
    const diferencia = primeraDiferencia(
      readFileSync(join(dir, 'salida.txt'), 'utf8'),
      resultado.salida,
    );
    return diferencia === null ? [] : [`la salida no coincide con salida.txt (${diferencia}).`];
  });
}

/**
 * Verifica los datos sintéticos de una unidad: corre _datos/generar.R (con su
 * semilla) en una carpeta temporal y exige que cada CSV de los ejercicios de la
 * unidad sea idéntico a uno generado (finales de línea aparte). Devuelve los
 * errores y cuántos CSV comprobó.
 */
export function verificarDatosR(
  unidad: string,
  rscript: string,
  raiz?: string,
): { errores: string[]; comprobados: number } {
  const errores = revisarCarpetaDatos(unidad, raiz);
  if (errores.length > 0) return { errores, comprobados: 0 };
  const generador = readFileSync(join(carpetaR(raiz), unidad, CARPETA_DATOS, GENERADOR), 'utf8');
  const estaticos = revisarScriptR(generador, []).map((e) =>
    e.replace(/^script\.R/, `${CARPETA_DATOS}/${GENERADOR}`),
  );
  if (estaticos.length > 0) return { errores: estaticos, comprobados: 0 };
  return conTemporal('cuaderno-r-datos-', (temporal) => {
    writeFileSync(join(temporal, 'ejecutar.R'), `options(warn = 2)\n${generador}`);
    const resultado = ejecutarR(rscript, temporal, 'ejecutar.R');
    if (!resultado.ok) {
      return {
        errores: [`${GENERADOR} terminó con error (o un warning):\n${resultado.error}`],
        comprobados: 0,
      };
    }
    const generados = new Map(
      readdirSync(temporal)
        .filter((n) => n.endsWith('.csv'))
        .map((n) => [n, normalizarSalida(readFileSync(join(temporal, n), 'utf8'))]),
    );
    const fallos: string[] = [];
    let comprobados = 0;
    for (const [nombre, ejercicios] of csvDeLaUnidad(unidad, raiz)) {
      const esperado = generados.get(nombre);
      for (const ejercicio of ejercicios) {
        comprobados += 1;
        if (esperado === undefined) {
          fallos.push(`${ejercicio}/${nombre} no lo genera ${CARPETA_DATOS}/${GENERADOR}.`);
          continue;
        }
        const actual = normalizarSalida(
          readFileSync(join(carpetaR(raiz), ejercicio, nombre), 'utf8'),
        );
        if (actual !== esperado) {
          fallos.push(
            `${ejercicio}/${nombre} no coincide con lo que genera ${GENERADOR} (¿datos editados a mano?).`,
          );
        }
      }
    }
    return { errores: fallos, comprobados };
  });
}

// ---------------------------------------------------------------------------
// Prueba diferencial: el motor contra R con entradas pseudoaleatorias (semilla fija)

/** Generador reproducible (mulberry32). */
export function generador(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Caso {
  readonly funcion: string;
  readonly args: readonly number[];
  /** Resultado del motor. */
  readonly motor: number;
  /** Comparación exacta (cuantiles discretos). */
  readonly exacto: boolean;
  /** Holgura absoluta que se suma al error relativo (por defecto, HOLGURA). */
  readonly holgura?: number;
}

/** Cada función del motor con sus argumentos en el orden de R (cola: 1 = inferior). */
const EVALUADORES: Readonly<Record<string, (a: readonly number[]) => number>> = {
  dbinom: (a) => motor.dbinom(n(a, 0), n(a, 1), n(a, 2)),
  pbinom: (a) => motor.pbinom(n(a, 0), n(a, 1), n(a, 2), a[3] === 1),
  qbinom: (a) => motor.qbinom(n(a, 0), n(a, 1), n(a, 2)),
  dhyper: (a) => motor.dhyper(n(a, 0), n(a, 1), n(a, 2), n(a, 3)),
  phyper: (a) => motor.phyper(n(a, 0), n(a, 1), n(a, 2), n(a, 3), a[4] === 1),
  dpois: (a) => motor.dpois(n(a, 0), n(a, 1)),
  ppois: (a) => motor.ppois(n(a, 0), n(a, 1), a[2] === 1),
  qpois: (a) => motor.qpois(n(a, 0), n(a, 1)),
  dgeom: (a) => motor.dgeom(n(a, 0), n(a, 1)),
  pgeom: (a) => motor.pgeom(n(a, 0), n(a, 1), a[2] === 1),
  dnbinom: (a) => motor.dnbinom(n(a, 0), n(a, 1), n(a, 2)),
  pnbinom: (a) => motor.pnbinom(n(a, 0), n(a, 1), n(a, 2), a[3] === 1),
  punif: (a) => motor.punif(n(a, 0), n(a, 1), n(a, 2), a[3] === 1),
  qunif: (a) => motor.qunif(n(a, 0), n(a, 1), n(a, 2)),
  pexp: (a) => motor.pexp(n(a, 0), n(a, 1), a[2] === 1),
  qexp: (a) => motor.qexp(n(a, 0), n(a, 1)),
  dnorm: (a) => motor.dnorm(n(a, 0), n(a, 1), n(a, 2)),
  pnorm: (a) => motor.pnorm(n(a, 0), n(a, 1), n(a, 2), a[3] === 1),
  qnorm: (a) => motor.qnorm(n(a, 0), n(a, 1), n(a, 2)),
  dt: (a) => motor.dt(n(a, 0), n(a, 1)),
  pt: (a) => motor.pt(n(a, 0), n(a, 1), a[2] === 1),
  qt: (a) => motor.qt(n(a, 0), n(a, 1)),
  dchisq: (a) => motor.dchisq(n(a, 0), n(a, 1)),
  pchisq: (a) => motor.pchisq(n(a, 0), n(a, 1), a[2] === 1),
  qchisq: (a) => motor.qchisq(n(a, 0), n(a, 1)),
  df: (a) => motor.df(n(a, 0), n(a, 1), n(a, 2)),
  pf: (a) => motor.pf(n(a, 0), n(a, 1), n(a, 2), a[3] === 1),
  qf: (a) => motor.qf(n(a, 0), n(a, 1), n(a, 2)),
};

function n(a: readonly number[], i: number): number {
  return a[i] ?? Number.NaN;
}

const EXACTOS = new Set(['qbinom', 'qpois']);

/** Casos de distribuciones con el resultado del motor. */
export function casosDistribuciones(cantidad: number, semilla = 20261208): Caso[] {
  const azar = generador(semilla);
  const entre = (a: number, b: number) => a + azar() * (b - a);
  const enteroEntre = (a: number, b: number) => Math.floor(entre(a, b + 1));
  const redondo = (v: number, d = 3) => Number(v.toFixed(d));
  const prob = () => redondo(entre(0.01, 0.99));
  const cola = () => (azar() < 0.5 ? 1 : 0);
  const hiper = (conCola: boolean) => {
    const m = enteroEntre(1, 200);
    const nf = enteroEntre(1, 200);
    const k = enteroEntre(0, m + nf);
    const base = [enteroEntre(0, Math.min(k, m)), m, nf, k];
    return conCola ? [...base, cola()] : base;
  };
  const tasa = () => redondo(entre(0.1, 80));
  const conTasa = (conCola: boolean) => {
    const l = tasa();
    const base = [enteroEntre(0, Math.ceil(l * 2 + 10)), l];
    return conCola ? [...base, cola()] : base;
  };
  const binom = (conCola: boolean) => {
    const size = enteroEntre(1, 300);
    const base = [enteroEntre(0, size), size, prob()];
    return conCola ? [...base, cola()] : base;
  };
  const unif = () => {
    const a = redondo(entre(-50, 50));
    const b = redondo(a + entre(0.5, 40));
    return [redondo(entre(a - 5, b + 5)), a, b, cola()];
  };
  const normal = () => {
    const m = redondo(entre(-100, 100));
    const s = redondo(entre(0.1, 30));
    return [redondo(m + s * entre(-12, 12)), m, s, cola()];
  };
  const pCola = () =>
    azar() < 0.2 ? Number((10 ** -entre(3, 30)).toPrecision(6)) : redondo(entre(0.001, 0.999), 6);
  const generadores: [string, () => number[]][] = [
    ['dbinom', () => binom(false)],
    ['pbinom', () => binom(true)],
    ['qbinom', () => [prob(), enteroEntre(1, 300), prob()]],
    ['dhyper', () => hiper(false)],
    ['phyper', () => hiper(true)],
    ['dpois', () => conTasa(false)],
    ['ppois', () => conTasa(true)],
    ['qpois', () => [prob(), tasa()]],
    ['dgeom', () => [enteroEntre(0, 40), prob()]],
    ['pgeom', () => [enteroEntre(0, 40), prob(), cola()]],
    ['dnbinom', () => [enteroEntre(0, 60), enteroEntre(1, 20), prob()]],
    ['pnbinom', () => [enteroEntre(0, 60), enteroEntre(1, 20), prob(), cola()]],
    ['punif', unif],
    [
      'qunif',
      () => {
        const a = redondo(entre(-50, 50));
        return [prob(), a, redondo(a + entre(0.5, 40))];
      },
    ],
    ['pexp', () => [redondo(entre(0, 30)), redondo(entre(0.01, 5)), cola()]],
    ['qexp', () => [prob(), redondo(entre(0.01, 5))]],
    ['dnorm', () => [redondo(entre(-8, 8)), 0, 1]],
    ['pnorm', normal],
    ['qnorm', () => [pCola(), redondo(entre(-100, 100)), redondo(entre(0.1, 30))]],
  ];
  const casos: Caso[] = [];
  for (let i = 0; i < cantidad; i += 1) {
    const entrada = generadores[i % generadores.length];
    if (entrada === undefined) continue;
    const [funcion, crear] = entrada;
    const evaluar = EVALUADORES[funcion];
    if (evaluar === undefined) throw new Error(`Sin evaluador para ${funcion}.`);
    const args = crear();
    casos.push({ funcion, args, motor: evaluar(args), exacto: EXACTOS.has(funcion) });
  }
  return casos;
}

/** Cerca de 0, lo que se perdona en valor absoluto a las medidas y a las primeras distribuciones. */
const HOLGURA = 1e-13;
/** En t, χ² y F, solo lo que ya no cabe en un número: si no, una cola de 1e-30 pasaría siempre. */
const HOLGURA_MINIMA = 1e-300;

/** Grados de libertad de borde: los topes, el salto en 2 y dos de Welch (con decimales). */
const GL_DE_BORDE = [1, 1.5, 2, 2.7, 9, 30.43, 250, 10_000];
const P_DE_BORDE = [1e-30, 1e-12, 1e-6, 0.005, 0.025, 0.05, 0.5, 0.95, 0.975, 0.995, 1 - 1e-9];

/**
 * Casos de t, χ² y F: los cruces de bordes (grados de libertad por probabilidades y
 * valores que caen muy lejos en las colas) y `cantidad` más, pseudoaleatorios.
 *
 * El `qf` de R calcula (1/x − 1)·gl2/gl1 y pierde cifras si el cuantil es casi 0: ahí
 * se perdona ese redondeo. Como el motor no lo tiene, cada cuantil de F se comprueba
 * además de vuelta: el `pf` de R en ese punto tiene que dar la probabilidad pedida.
 */
export function casosMuestrales(cantidad: number, semilla = 20261224): Caso[] {
  const azar = generador(semilla);
  const entre = (a: number, b: number) => a + azar() * (b - a);
  const cifras = (x: number) => Number(x.toPrecision(6));
  const gl = () => {
    const x = 10 ** entre(0, 4);
    return azar() < 0.5 ? Math.floor(x) : cifras(x);
  };
  const cola = () => (azar() < 0.5 ? 1 : 0);
  const p = () =>
    azar() < 0.3 ? cifras(10 ** -entre(2, 30)) : Number(entre(0.0001, 0.9999).toFixed(6));
  const enT = () => cifras((azar() < 0.5 ? -1 : 1) * 10 ** entre(-4, 2));
  /** Alrededor del centro de χ²: de casi 0 a varias veces los grados de libertad. */
  const enChi = (g: number) => cifras(g * 10 ** entre(-3, 0.9));
  const enF = () => cifras(10 ** entre(-5, 3));

  const lista: [string, number[]][] = [];
  for (const g of GL_DE_BORDE) {
    for (const q of P_DE_BORDE) lista.push(['qt', [q, g]], ['qchisq', [q, g]]);
    for (const x of [-1e4, -40, -2, -1e-6, 0, 0.7, 6, 1e4]) {
      lista.push(['dt', [x, g]], ['pt', [x, g, 1]], ['pt', [x, g, 0]]);
    }
    for (const veces of [-1, 0, 1e-9, 0.01, 0.5, 1, 1 + 1e-9, 1.5, 4]) {
      const x = veces * g;
      lista.push(['dchisq', [x, g]], ['pchisq', [x, g, 1]], ['pchisq', [x, g, 0]]);
    }
    for (const g2 of GL_DE_BORDE) {
      for (const q of P_DE_BORDE) lista.push(['qf', [q, g, g2]]);
      for (const x of [-1, 0, 1e-9, 0.02, 1, 1.3, 25, 1e5]) {
        lista.push(['df', [x, g, g2]], ['pf', [x, g, g2, 1]], ['pf', [x, g, g2, 0]]);
      }
    }
  }
  const sortear: readonly (() => [string, number[]])[] = [
    () => ['dt', [enT(), gl()]],
    () => ['pt', [enT(), gl(), cola()]],
    () => ['qt', [p(), gl()]],
    () => {
      const g = gl();
      return ['dchisq', [enChi(g), g]];
    },
    () => {
      const g = gl();
      return ['pchisq', [enChi(g), g, cola()]];
    },
    () => ['qchisq', [p(), gl()]],
    () => ['df', [enF(), gl(), gl()]],
    () => ['pf', [enF(), gl(), gl(), cola()]],
    () => ['qf', [p(), gl(), gl()]],
  ];
  for (let i = 0; i < cantidad; i += 1) {
    const uno = sortear[i % sortear.length];
    if (uno !== undefined) lista.push(uno());
  }
  return lista.flatMap(([funcion, args]): Caso[] => {
    const evaluar = EVALUADORES[funcion];
    if (evaluar === undefined) throw new Error(`Sin evaluador para ${funcion}.`);
    const valor = evaluar(args);
    const caso = { funcion, args, motor: valor, exacto: false, holgura: HOLGURA_MINIMA };
    if (funcion !== 'qf') return [caso];
    const [q, g1, g2] = [n(args, 0), n(args, 1), n(args, 2)];
    const inferior = q <= 0.5;
    return [
      { ...caso, holgura: 8 * Number.EPSILON * (g2 / g1) },
      {
        ...caso,
        funcion: 'pf',
        args: [valor, g1, g2, inferior ? 1 : 0],
        motor: inferior ? q : 1 - q,
      },
    ];
  });
}

export interface MuestraDiferencial {
  readonly datos: readonly number[];
  readonly otros: readonly number[];
  readonly p: number;
  /** Resultados del motor, en el orden de MEDIDAS. */
  readonly motor: readonly number[];
}

export const MEDIDAS = [
  'mean',
  'median',
  'var',
  'sd',
  'q6',
  'q7',
  'iqr',
  'skew',
  'kurtosis',
  'trimmed',
  'mad',
  'cor',
] as const;

/** Muestras pseudoaleatorias con sus medidas según el motor. */
export function muestrasDescriptivas(cantidad: number, semilla = 7): MuestraDiferencial[] {
  const azar = generador(semilla);
  const muestras: MuestraDiferencial[] = [];
  for (let i = 0; i < cantidad; i += 1) {
    const n = 3 + Math.floor(azar() * 60);
    const escala = 10 ** Math.floor(azar() * 4);
    // Con repetidos a propósito (valores redondeados) para la moda y los cuantiles.
    const datos = Array.from({ length: n }, () => Number((azar() * escala).toFixed(1)));
    const otros = datos.map((v) => Number((v * 0.5 + azar() * escala).toFixed(1)));
    const p = Number(azar().toFixed(2));
    const constante = new Set(datos).size === 1 || new Set(otros).size === 1;
    muestras.push({
      datos,
      otros,
      p,
      motor: [
        motor.media(datos),
        motor.mediana(datos),
        motor.varianza(datos),
        motor.desviacion(datos),
        motor.cuantilManual(datos, p),
        motor.cuantilR(datos, p),
        motor.rangoIntercuartilico(datos),
        constante ? Number.NaN : motor.asimetria(datos),
        constante ? Number.NaN : motor.curtosis(datos),
        motor.mediaRecortada(datos),
        motor.mad(datos),
        constante ? Number.NaN : motor.correlacion(datos, otros),
      ],
    });
  }
  return muestras;
}

/** ¿Coinciden el motor y R? Tolerancia relativa 1e-9, más la holgura absoluta cerca de 0. */
export function coinciden(
  motorValor: number,
  rValor: number,
  exacto: boolean,
  holgura = HOLGURA,
): boolean {
  if (Number.isNaN(motorValor) && Number.isNaN(rValor)) return true;
  if (exacto || !Number.isFinite(rValor)) return motorValor === rValor;
  return Math.abs(motorValor - rValor) <= holgura + 1e-9 * Math.abs(rValor);
}

/** Un número escrito por R: su infinito es «Inf», que Number() no entiende. */
const numeroDeR = (texto: string | undefined): number =>
  Number((texto ?? '').trim().replace(/^(-?)Inf$/, '$1Infinity'));

const SCRIPT_DIFERENCIAL = join(import.meta.dirname, 'diferencial.R');

/** Corre la prueba diferencial. Devuelve las discrepancias (vacío si todo coincide). */
export function pruebaDiferencial(
  rscript: string,
  casos: readonly Caso[],
  muestras: readonly MuestraDiferencial[],
): { comparados: number; discrepancias: string[] } {
  return conTemporal('cuaderno-r-dif-', (temporal) => {
    writeFileSync(
      join(temporal, 'casos.csv'),
      casos.map((c) => [c.funcion, ...c.args.map((a) => a.toPrecision(17))].join(',')).join('\n') +
        '\n',
    );
    writeFileSync(
      join(temporal, 'muestras.csv'),
      muestras.map((m) => [m.p, m.datos.join(' '), m.otros.join(' ')].join(';')).join('\n') + '\n',
    );
    copyFileSync(SCRIPT_DIFERENCIAL, join(temporal, 'diferencial.R'));
    const resultado = ejecutarR(rscript, temporal, 'diferencial.R');
    if (!resultado.ok) return { comparados: 0, discrepancias: [`R falló: ${resultado.error}`] };
    const lineas = normalizarSalida(resultado.salida).split('\n');
    const esperadas = casos.length + muestras.length;
    if (lineas.length !== esperadas) {
      return {
        comparados: 0,
        discrepancias: [
          `R devolvió ${String(lineas.length)} líneas; se esperaban ${String(esperadas)}.`,
        ],
      };
    }
    const discrepancias: string[] = [];
    let comparados = 0;
    casos.forEach((c, i) => {
      const r = numeroDeR(lineas[i]);
      comparados += 1;
      if (!coinciden(c.motor, r, c.exacto, c.holgura)) {
        discrepancias.push(
          `${c.funcion}(${c.args.join(', ')}): motor ${String(c.motor)}, R ${String(r)}`,
        );
      }
    });
    muestras.forEach((m, j) => {
      const valores = (lineas[casos.length + j] ?? '')
        .split(' ')
        .map((v) => (v === 'NA' ? Number.NaN : Number(v)));
      MEDIDAS.forEach((medida, k) => {
        comparados += 1;
        const mv = m.motor[k] ?? Number.NaN;
        const rv = valores[k] ?? Number.NaN;
        if (!coinciden(mv, rv, false)) {
          discrepancias.push(
            `${medida} de la muestra ${String(j + 1)} (n = ${String(m.datos.length)}): motor ${String(mv)}, R ${String(rv)}`,
          );
        }
      });
    });
    return { comparados, discrepancias };
  });
}

// ---------------------------------------------------------------------------
// Calculadora descriptiva: el código R que muestra da lo mismo que ella

/** Muestras de prueba de la calculadora: pseudoaleatorias y casos borde. */
export function muestrasCalculadora(cantidad: number, semilla = 1209): number[][] {
  const azar = generador(semilla);
  const muestras: number[][] = [
    [5, 5, 5],
    [3, 1, 2],
    [1, 1, 2, 2],
    [-2.5, 0, 0, 1.25, 1e9],
    [12, 15, 15, 17, 18, 19, 21, 22, 22, 22, 25, 41],
    Array.from({ length: 500 }, (_, i) => (i * 37) % 101),
  ];
  for (let i = 0; i < cantidad; i += 1) {
    const n = 2 + Math.floor(azar() * 80);
    const escala = 10 ** Math.floor(azar() * 4);
    const desplazamiento = azar() < 0.3 ? -escala / 2 : 0;
    muestras.push(
      Array.from({ length: n }, () => Number((desplazamiento + azar() * escala).toFixed(1))),
    );
  }
  return muestras;
}

/**
 * Evalúa en R, para cada muestra, las mismas expresiones que muestra el código
 * equivalente (EXPRESIONES_R) y las compara con el resumen de la calculadora;
 * además ejecuta el código completo de dos muestras (sin errores ni warnings).
 */
export function pruebaCalculadora(
  rscript: string,
  muestras: readonly number[][],
): { comparados: number; discrepancias: string[] } {
  const e = EXPRESIONES_R;
  const bloques = muestras.map((x) =>
    [
      `x <- c(${x.map(literal).join(', ')})`,
      `m <- ${e.modas}`,
      'modas <- if (max(table(x)) == 1) numeric(0) else as.numeric(names(m))',
      'f <- fivenum(x)',
      'd <- psych::describe(x)',
      `v <- c(${e.media}, ${e.mediana}, ${e.rango}, ${e.varianza}, ${e.desviacion}, ${e.q1Mano}, ${e.q1Quantile}, ${e.q1Boxplot}, f[2] - 1.5 * (f[4] - f[2]), f[4] + 1.5 * (f[4] - f[2]), d$skew, d$kurtosis)`,
      `cat(sprintf("%.17g", v), "|", sprintf("%.17g", modas), "|", sprintf("%.17g", sort(${e.atipicos})), "\n")`,
    ].join('\n'),
  );
  return conTemporal('cuaderno-r-calc-', (temporal) => {
    writeFileSync(join(temporal, 'calculadora.R'), `options(warn = 2)\n${bloques.join('\n')}\n`);
    const resultado = ejecutarR(rscript, temporal, 'calculadora.R');
    if (!resultado.ok) return { comparados: 0, discrepancias: [`R falló: ${resultado.error}`] };
    const lineas = normalizarSalida(resultado.salida).split('\n');
    if (lineas.length !== muestras.length) {
      return {
        comparados: 0,
        discrepancias: [
          `R devolvió ${String(lineas.length)} líneas; se esperaban ${String(muestras.length)}.`,
        ],
      };
    }
    const discrepancias: string[] = [];
    let comparados = 0;
    const leer = (parte: string | undefined) =>
      (parte ?? '')
        .trim()
        .split(/\s+/)
        .filter((t) => t !== '')
        .map(Number);
    muestras.forEach((x, i) => {
      const [escalares, modas, atipicos] = (lineas[i] ?? '').split('|');
      const r = resumirMuestra(x);
      const esperados = [
        r.media,
        r.mediana,
        r.rango,
        r.varianza,
        r.desviacion,
        r.q1.mano,
        r.q1.quantile,
        r.q1.boxplot,
        r.caja.vallas[0],
        r.caja.vallas[1],
        r.asimetria ?? Number.NaN,
        r.curtosis ?? Number.NaN,
      ];
      const deR = leer(escalares);
      esperados.forEach((valor, k) => {
        comparados += 1;
        if (!coinciden(valor, deR[k] ?? Number.NaN, false)) {
          discrepancias.push(
            `muestra ${String(i + 1)}, medida ${String(k + 1)}: calculadora ${String(valor)}, R ${String(deR[k])}`,
          );
        }
      });
      for (const [nombre, nuestras, suyas] of [
        ['modas', r.modas, leer(modas)],
        ['atípicos', r.caja.atipicos, leer(atipicos)],
      ] as const) {
        comparados += 1;
        const iguales =
          nuestras.length === suyas.length &&
          nuestras.every((v, k) => coinciden(v, suyas[k] ?? Number.NaN, false));
        if (!iguales) {
          discrepancias.push(
            `muestra ${String(i + 1)}, ${nombre}: calculadora [${nuestras.join(', ')}], R [${suyas.join(', ')}]`,
          );
        }
      }
    });
    // El código completo que ve el lector corre sin errores ni warnings.
    for (const x of muestras.slice(0, 2)) {
      writeFileSync(join(temporal, 'codigo.R'), `options(warn = 2)\n${codigoR(x)}\n`);
      const completo = ejecutarR(rscript, temporal, 'codigo.R');
      comparados += 1;
      if (!completo.ok) discrepancias.push(`El código R mostrado falla: ${completo.error}`);
    }
    return { comparados, discrepancias };
  });
}

// ---------------------------------------------------------------------------
// Explorador de distribuciones: el código R que muestra da lo mismo que él

/** Consultas de prueba: el ejemplo de cada distribución y otras pseudoaleatorias. */
export function consultasExplorador(cantidad: number, semilla = 2412): Consulta[] {
  const azar = generador(semilla);
  const entre = (min: number, max: number) => min + azar() * (max - min);
  const entero = (min: number, max: number) => Math.floor(entre(min, max + 1));
  const redondo = (x: number) => Number(x.toFixed(3));
  const sortear: Readonly<Record<NombreDistribucion, () => number[]>> = {
    binomial: () => [entero(1, 100), redondo(entre(0.01, 0.99))],
    geometrica: () => [redondo(entre(0.05, 0.99))],
    hipergeometrica: () => {
      const poblacion = entero(60, 1000);
      return [poblacion, entero(0, poblacion), entero(1, 60)];
    },
    poisson: () => [redondo(entre(0.1, 50))],
    uniforme: () => {
      const a = redondo(entre(-50, 50));
      return [a, redondo(a + entre(0.5, 80))];
    },
    normal: () => [redondo(entre(-100, 100)), redondo(entre(0.1, 30))],
    exponencial: () => [redondo(entre(0.01, 5))],
  };
  // Los topes de cada parámetro, con extremos lejos de la media: ahí se pierden las colas.
  const enLosTopes: readonly [NombreDistribucion, readonly number[], number, number][] = [
    ['binomial', [1, 0.01], 0, 1],
    ['binomial', [100, 0.99], 40, 60],
    ['geometrica', [0.05], 90, 400],
    ['geometrica', [0.99], 0, 6],
    ['hipergeometrica', [1000, 1000, 60], 59, 60],
    ['hipergeometrica', [1000, 5, 60], 4, 5],
    ['poisson', [0.1], 0, 9],
    ['poisson', [50], 120, 200],
    ['uniforme', [1, 1.001], 1, 1.0005],
    ['uniforme', [-100000, 100000], -99999, 1e6],
    ['normal', [500, 8], 600, 700],
    ['normal', [0, 0.001], -0.001, 0.002],
    ['normal', [0, 100000], -1e6, 1e6],
    ['exponencial', [0.001], 0, 1e4],
    ['exponencial', [1000], 0.001, 0.02],
    ['exponencial', [1], 40, 50],
  ];
  const consultas: Consulta[] = [];
  for (const distribucion of DISTRIBUCIONES) {
    const d = CATALOGO[distribucion];
    for (const evento of EVENTOS) {
      consultas.push({
        distribucion,
        parametros: d.parametros.map((p) => p.inicial),
        evento,
        a: d.a,
        b: d.b,
      });
    }
    for (let i = 0; i < cantidad; i += 1) {
      const parametros = sortear[distribucion]();
      const [desde, hasta] = d.rango(parametros);
      const extremos = [entre(desde, hasta), entre(desde, hasta)]
        .map((x) => (d.tipo === 'discreta' ? Math.floor(x) : redondo(x)))
        .sort((x, y) => x - y);
      consultas.push({
        distribucion,
        parametros,
        evento: EVENTOS[i % EVENTOS.length] ?? 'entre',
        a: extremos[0] ?? 0,
        b: extremos[1] ?? 0,
      });
    }
  }
  for (const [distribucion, parametros, a, b] of enLosTopes) {
    for (const evento of EVENTOS) consultas.push({ distribucion, parametros, evento, a, b });
  }
  return consultas;
}

/** E[X] y V[X] en R, sumando o integrando la f.d.p. (no con la fórmula cerrada). */
function momentosR(sufijo: string, args: string, consulta: Consulta): string {
  if (CATALOGO[consulta.distribucion].tipo === 'discreta') {
    return `k <- 0:5000; fk <- d${sufijo}(k, ${args}); m <- sum(k * fk); s <- sum((k - m)^2 * fk)`;
  }
  // E[X] = ∫ de la función cuantil en (0, 1), por el punto medio.
  return `u <- (seq_len(200000) - 0.5) / 200000; k <- q${sufijo}(u, ${args}); m <- mean(k); s <- mean((k - m)^2)`;
}

/**
 * Evalúa en R el código que muestra el explorador en cada consulta y lo compara
 * con su probabilidad; en las consultas de ejemplo compara también E[X] y V[X].
 */
export function pruebaExplorador(
  rscript: string,
  consultas: readonly Consulta[],
): { comparados: number; discrepancias: string[] } {
  const calculos = consultas.map((c) => calcular(c));
  const lineas = calculos.map((c, i) => {
    const d = CATALOGO[c.consulta.distribucion];
    const momentos = momentosR(d.sufijoR, d.argumentosR(c.consulta.parametros), c.consulta);
    return [
      `p <- {\n${codigoExplorador(c)}\n}`,
      i % 4 === 0 ? momentos : 'm <- NA; s <- NA',
      'cat(sprintf("%.17g", c(p, m, s)), "\\n")',
    ].join('\n');
  });
  return conTemporal('cuaderno-r-expl-', (temporal) => {
    writeFileSync(join(temporal, 'explorador.R'), `options(warn = 2)\n${lineas.join('\n')}\n`);
    const resultado = ejecutarR(rscript, temporal, 'explorador.R');
    if (!resultado.ok) return { comparados: 0, discrepancias: [`R falló: ${resultado.error}`] };
    const deR = normalizarSalida(resultado.salida).split('\n');
    if (deR.length !== consultas.length) {
      return {
        comparados: 0,
        discrepancias: [
          `R devolvió ${String(deR.length)} líneas; se esperaban ${String(consultas.length)}.`,
        ],
      };
    }
    const discrepancias: string[] = [];
    let comparados = 0;
    calculos.forEach((c, i) => {
      const [p, m, s] = (deR[i] ?? '').trim().split(/\s+/).map(Number);
      const { distribucion, parametros, evento } = c.consulta;
      const caso = `${distribucion}(${parametros.join(', ')}) ${evento} ${String(c.consulta.a)}, ${String(c.consulta.b)}`;
      const revisar = (nombre: string, nuestro: number, suyo: number, tolerancia: number) => {
        comparados += 1;
        if (!(Math.abs(nuestro - suyo) <= tolerancia)) {
          discrepancias.push(
            `${caso}, ${nombre}: explorador ${String(nuestro)}, R ${String(suyo)}`,
          );
        }
      };
      revisar('probabilidad', c.probabilidad, p ?? Number.NaN, 1e-12);
      if (i % 4 === 0) {
        // Las continuas se integran por puntos: se compara con 4 cifras.
        const relativa = CATALOGO[distribucion].tipo === 'discreta' ? 1e-9 : 1e-4;
        revisar('E[X]', c.media, m ?? Number.NaN, relativa * Math.max(1, c.desviacion));
        revisar('V[X]', c.varianza, s ?? Number.NaN, relativa * 5 * Math.max(1e-9, c.varianza));
      }
    });
    return { comparados, discrepancias };
  });
}
