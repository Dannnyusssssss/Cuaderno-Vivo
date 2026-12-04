// «Estudio» (DESIGN.md §5): un archivo real de cpp/ fijo a la izquierda y, a su
// lado, la explicación de la parte elegida: una frase corta y «Más teoría»
// plegado (por qué, cómo funciona, memoria, error que evita). Lógica pura del
// build: lee el archivo, ancla cada tramo a su texto (si el archivo cambia, el
// build se detiene) y exige que toda línea de código pertenezca a un solo tramo.
//
// Un tramo agrupa líneas con un mismo sentido, también separadas (la guarda de
// inclusión: líneas 1, 2 y 23). Las explicaciones son texto plano; lo que va
// entre `comillas invertidas` se muestra como código. Nada se interpreta como HTML.

import { leerArchivo } from './ejercicios-cpp.ts';
import { sangriaDe } from './lineas-cpp.ts';
import { aCorchetes } from './notacion-cpp.ts';
import { CLASE_TOKEN, tokenizar } from './tokenizador-cpp.ts';

/** Qué es la parte explicada (se muestra junto a la referencia). */
export const TIPOS_PARTE = [
  'directiva',
  'declaracion',
  'clase',
  'visibilidad',
  'atributo',
  'constructor',
  'destructor',
  'metodo',
  'metodos',
  'operador',
  'funcion',
  'sentencia',
  'cierre',
] as const;
export type TipoParte = (typeof TIPOS_PARTE)[number];

export const NOMBRE_TIPO: Readonly<Record<TipoParte, string>> = {
  directiva: 'Directiva',
  declaracion: 'Declaración',
  clase: 'Clase',
  visibilidad: 'Visibilidad',
  atributo: 'Atributo',
  constructor: 'Constructor',
  destructor: 'Destructor',
  metodo: 'Método',
  metodos: 'Métodos',
  operador: 'Operador',
  funcion: 'Función',
  sentencia: 'Sentencia',
  cierre: 'Cierre de bloque',
};

/** Un trozo de explicación: texto, o `código` (entre comillas invertidas). */
export interface Segmento {
  readonly texto: string;
  readonly codigo: boolean;
}

/**
 * La forma con la que se ancla una línea: la sangría tal cual y, después, cada
 * grupo de espacios como uno solo (realinear un comentario no cambia el sentido;
 * la sangría sí, porque distingue, por ejemplo, qué cierra cada `}`).
 */
export function normalizarLinea(linea: string): string {
  const sangria = /^[ \t]*/.exec(linea)?.[0] ?? '';
  return sangria + linea.slice(sangria.length).trimEnd().replace(/\s+/g, ' ');
}

/** ¿La línea tiene código (no está vacía ni es solo un comentario)? */
export function esLineaDeCodigo(linea: string): boolean {
  const t = linea.trim();
  return t !== '' && !t.startsWith('//');
}

/** Parte una explicación en texto y `código` (las comillas invertidas deben ir en pares). */
export function segmentosDe(explica: string, donde: string): Segmento[] {
  const partes = explica.split('`');
  if (partes.length % 2 === 0) throw new Error(`${donde}: comillas invertidas sin cerrar.`);
  const segmentos = partes.map((texto, i) => ({ texto, codigo: i % 2 === 1 }));
  if (segmentos.some((s) => s.codigo && s.texto.trim() === ''))
    throw new Error(`${donde}: código vacío entre comillas invertidas.`);
  return segmentos.filter((s) => s.texto !== '');
}

/** Apartados de «Más teoría», en este orden. */
export const APARTADOS = ['porque', 'como', 'memoria', 'error'] as const;
export type Apartado = (typeof APARTADOS)[number];

export const NOMBRE_APARTADO: Readonly<Record<Apartado, string>> = {
  porque: 'Por qué',
  como: 'Cómo funciona',
  memoria: 'Memoria',
  error: 'Error que evita',
};

export const TOPES_ESTUDIO = {
  corta: 200,
  apartado: 600,
  tramos: 120,
  lineasPorTramo: 40,
  lineasPorArchivo: 200,
} as const;

/** Una línea del tramo con su texto (`normalizarLinea`), que la ancla al archivo real. */
export interface LineaAnclada {
  readonly n: number;
  readonly texto: string;
}

export interface TramoEstudio {
  readonly lineas: readonly LineaAnclada[];
  readonly tipo: TipoParte;
  /** Qué hace, en una o dos frases (≤ 200 caracteres). */
  readonly corta: string;
  /** «Más teoría»: solo los apartados que aportan algo. */
  readonly mas?: Readonly<Partial<Record<Apartado, string>>>;
}

export interface DefinicionEstudioCodigo {
  /** Qué se estudia: un archivo de código (por defecto) o un diagrama (`estudio-uml.ts`). */
  readonly artefacto?: 'codigo';
  /** Ruta del ejercicio dentro de cpp/. */
  readonly ejercicio: string;
  readonly archivo: string;
  /** En orden de lectura: por su primera línea. */
  readonly tramos: readonly TramoEstudio[];
}

export interface Token {
  readonly texto: string;
  readonly clase: string | undefined;
}

export interface FilaEstudio {
  readonly numero: number;
  /** Vista con `*(a + i)` (la del archivo). */
  readonly punteros: readonly Token[];
  /** Vista con corchetes, solo si la línea cambia. */
  readonly corchetes: readonly Token[] | undefined;
  /** Espacios iniciales para la sangría colgante (par y con tope). */
  readonly sangria: number;
  /** Índice del tramo al que pertenece, o undefined (vacía o solo comentario). */
  readonly tramo: number | undefined;
}

export interface EntradaEstudio {
  readonly indice: number;
  /** «Línea 8», «Líneas 6 y 7», «Líneas 1, 2 y 23». */
  readonly referencia: string;
  readonly tipo: string;
  readonly lineas: readonly number[];
  readonly corta: readonly Segmento[];
  readonly mas: readonly { readonly titulo: string; readonly texto: readonly Segmento[] }[];
}

export interface EstudioPreparado {
  readonly archivo: string;
  readonly filas: readonly FilaEstudio[];
  readonly entradas: readonly EntradaEstudio[];
}

/** «Línea 8», «Líneas 6 y 7», «Líneas 1, 2 y 23». */
export function referenciaDe(lineas: readonly number[]): string {
  const n = lineas.map(String);
  if (n.length === 1) return `Línea ${n[0] ?? ''}`;
  return `Líneas ${n.slice(0, -1).join(', ')} y ${n.at(-1) ?? ''}`;
}

/**
 * La frase corta y «Más teoría» de una entrada, ya validados (topes, apartados
 * conocidos, comillas invertidas en pares). Sirve al Estudio de código y al de diagrama.
 */
export function textosDeEntrada(
  t: { readonly corta: string; readonly mas?: Readonly<Partial<Record<Apartado, string>>> },
  donde: string,
): Pick<EntradaEstudio, 'corta' | 'mas'> {
  const corta = t.corta.trim();
  if (corta === '' || t.corta.length > TOPES_ESTUDIO.corta)
    throw new Error(
      `${donde}: la frase corta está vacía o pasa de ${String(TOPES_ESTUDIO.corta)} caracteres (${String(t.corta.length)}).`,
    );
  const mas = APARTADOS.flatMap((a) => {
    const texto = t.mas?.[a];
    if (texto === undefined) return [];
    if (texto.trim() === '' || texto.length > TOPES_ESTUDIO.apartado)
      throw new Error(
        `${donde}: «${NOMBRE_APARTADO[a]}» está vacío o pasa de ${String(TOPES_ESTUDIO.apartado)} caracteres.`,
      );
    return [{ titulo: NOMBRE_APARTADO[a], texto: segmentosDe(texto, `${donde}, ${a}`) }];
  });
  if (t.mas !== undefined) {
    const desconocidos = Object.keys(t.mas).filter(
      (k) => !(APARTADOS as readonly string[]).includes(k),
    );
    if (desconocidos.length > 0)
      throw new Error(`${donde}: apartados desconocidos (${desconocidos.join(', ')}).`);
  }
  return { corta: segmentosDe(corta, `${donde}, corta`), mas };
}

const resaltar = (texto: string): Token[] =>
  tokenizar(texto).map((t) => ({ texto: t.texto, clase: CLASE_TOKEN[t.tipo] }));

const esTipo = (t: unknown): t is TipoParte =>
  typeof t === 'string' && (TIPOS_PARTE as readonly string[]).includes(t);

/**
 * Prepara un Estudio de código: filas (con las dos vistas de notación, la
 * sangría y su tramo) y entradas (referencia, tipo, frase corta y «Más
 * teoría»). Lanza un Error con el motivo si algo no cuadra: el build se detiene.
 */
export function prepararEstudioCodigo(def: DefinicionEstudioCodigo, id: string): EstudioPreparado {
  const en = `Estudio «${id}», ${def.archivo}`;
  const fuente = leerArchivo(def.ejercicio, def.archivo).replace(/\n$/, '');
  if (fuente.includes('/*')) throw new Error(`${en}: los comentarios /* */ no se admiten; usa //.`);
  const punteros = fuente.split('\n');
  const corchetes = aCorchetes(fuente).split('\n');
  if (punteros.length > TOPES_ESTUDIO.lineasPorArchivo)
    throw new Error(`${en}: demasiadas líneas.`);
  if (corchetes.length !== punteros.length)
    throw new Error(`${en}: la vista con corchetes no tiene las mismas líneas.`);
  if (def.tramos.length === 0 || def.tramos.length > TOPES_ESTUDIO.tramos)
    throw new Error(`${en}: entre 1 y ${String(TOPES_ESTUDIO.tramos)} tramos.`);

  const tramoDeLinea = new Map<number, number>();
  let primeraAnterior = 0;
  const entradas = def.tramos.map((t, indice): EntradaEstudio => {
    const donde = `${en}, tramo ${String(indice + 1)}`;
    if (t.lineas.length === 0 || t.lineas.length > TOPES_ESTUDIO.lineasPorTramo)
      throw new Error(`${donde}: entre 1 y ${String(TOPES_ESTUDIO.lineasPorTramo)} líneas.`);
    if (!esTipo(t.tipo)) throw new Error(`${donde}: tipo desconocido «${String(t.tipo)}».`);
    let previa = 0;
    for (const { n, texto } of t.lineas) {
      const original = punteros[n - 1];
      if (!Number.isSafeInteger(n) || original === undefined)
        throw new Error(`${donde}: la línea ${String(n)} no existe.`);
      if (n <= previa) throw new Error(`${donde}: las líneas van en orden y sin repetirse.`);
      previa = n;
      if (normalizarLinea(original) !== texto)
        throw new Error(
          `${donde}: la línea ${String(n)} cambió (se esperaba «${texto}» y hay «${normalizarLinea(original)}»). Revisa su explicación.`,
        );
      if (!esLineaDeCodigo(original))
        throw new Error(`${donde}: la línea ${String(n)} no tiene código que explicar.`);
      if (tramoDeLinea.has(n))
        throw new Error(`${donde}: la línea ${String(n)} ya está en otro tramo.`);
      tramoDeLinea.set(n, indice);
    }
    const primera = t.lineas[0]?.n ?? 0;
    if (primera <= primeraAnterior)
      throw new Error(`${donde}: los tramos van en orden de lectura (por su primera línea).`);
    primeraAnterior = primera;

    const lineas = t.lineas.map((l) => l.n);
    return {
      indice,
      referencia: referenciaDe(lineas),
      tipo: NOMBRE_TIPO[t.tipo],
      lineas,
      ...textosDeEntrada(t, donde),
    };
  });

  const filas = punteros.map((texto, i): FilaEstudio => {
    const numero = i + 1;
    const tramo = tramoDeLinea.get(numero);
    if (esLineaDeCodigo(texto) && tramo === undefined)
      throw new Error(
        `${en}: la línea ${String(numero)} («${texto.trim()}») no está en ningún tramo.`,
      );
    const otra = corchetes[i] ?? '';
    const tokens = resaltar(texto);
    return {
      numero,
      punteros: tokens,
      corchetes: otra === texto ? undefined : resaltar(otra),
      sangria: sangriaDe(tokens),
      tramo,
    };
  });

  return { archivo: def.archivo, filas, entradas };
}
