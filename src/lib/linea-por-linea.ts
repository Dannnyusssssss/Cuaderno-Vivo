// «Línea por línea»: un archivo real de cpp/ con la explicación de cada línea de
// código al lado. Lógica pura del build: lee el archivo, comprueba que cada
// explicación sigue apuntando al mismo texto (si el archivo cambia, el build se
// detiene en vez de explicar una línea que ya no es) y que ninguna línea de código
// quede sin explicar. Las líneas vacías y las de solo comentario se muestran sin
// explicación propia.
//
// Las explicaciones son texto plano; lo que va entre `comillas invertidas` se
// muestra como código. Nada se interpreta como HTML.

import { leerArchivo } from './ejercicios-cpp.ts';
import { aCorchetes } from './notacion-cpp.ts';
import { CLASE_TOKEN, tokenizar } from './tokenizador-cpp.ts';

export interface LineaExplicada {
  readonly linea: number;
  /**
   * El texto de la línea con su sangría y los espacios internos de más reducidos a
   * uno (`normalizarLinea`): se compara con el archivo real. La sangría distingue,
   * por ejemplo, qué cierra cada `}`.
   */
  readonly texto: string;
  readonly explica: string;
}

export interface ArchivoExplicado {
  readonly archivo: string;
  readonly lineas: readonly LineaExplicada[];
}

export interface DefinicionLineaPorLinea {
  readonly titulo: string;
  /** Ruta del ejercicio dentro de cpp/. */
  readonly ejercicio: string;
  readonly archivos: readonly ArchivoExplicado[];
}

export const TOPES_LINEA_POR_LINEA = {
  explicacion: 400,
  archivos: 4,
  lineasPorArchivo: 200,
} as const;

export interface Segmento {
  readonly texto: string;
  readonly codigo: boolean;
}

export interface Token {
  readonly texto: string;
  readonly clase: string | undefined;
}

export interface FilaPreparada {
  readonly numero: number;
  /** Vista con `*(a + i)` (la del archivo). */
  readonly punteros: readonly Token[];
  /** Vista con corchetes, solo si la línea cambia. */
  readonly corchetes: readonly Token[] | undefined;
  /** Línea vacía o de solo comentario. */
  readonly secundaria: boolean;
  readonly explicacion: readonly Segmento[] | undefined;
}

export interface ArchivoPreparado {
  readonly archivo: string;
  readonly filas: readonly FilaPreparada[];
}

/**
 * La forma con la que se ancla una explicación: la sangría tal cual y, después,
 * cada grupo de espacios como uno solo (realinear un comentario no cambia el sentido).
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

const resaltar = (texto: string): Token[] =>
  tokenizar(texto).map((t) => ({ texto: t.texto, clase: CLASE_TOKEN[t.tipo] }));

/**
 * Prepara un archivo: sus filas con las dos vistas y la explicación de cada línea
 * de código. Lanza un Error con el motivo si algo no cuadra (el build se detiene).
 */
export function prepararArchivo(
  ejercicio: string,
  def: ArchivoExplicado,
  id: string,
): ArchivoPreparado {
  const en = `LineaPorLinea «${id}», ${def.archivo}`;
  // leerArchivo ya normaliza los finales de línea a \n.
  const fuente = leerArchivo(ejercicio, def.archivo).replace(/\n$/, '');
  // Solo comentarios de línea: un /* */ se partiría mal al resaltar línea por línea.
  if (fuente.includes('/*'))
    throw new Error(`${en}: los comentarios /* */ no se admiten aquí; usa //.`);
  const punteros = fuente.split('\n');
  const corchetes = aCorchetes(fuente).split('\n');
  if (punteros.length > TOPES_LINEA_POR_LINEA.lineasPorArchivo)
    throw new Error(`${en}: demasiadas líneas.`);
  if (corchetes.length !== punteros.length)
    throw new Error(`${en}: la vista con corchetes no tiene las mismas líneas.`);

  const explicadas = new Map<number, LineaExplicada>();
  for (const e of def.lineas) {
    const original = punteros[e.linea - 1];
    if (!Number.isSafeInteger(e.linea) || original === undefined)
      throw new Error(`${en}: la línea ${String(e.linea)} no existe.`);
    if (explicadas.has(e.linea))
      throw new Error(`${en}: la línea ${String(e.linea)} se explica dos veces.`);
    if (normalizarLinea(original) !== e.texto) {
      throw new Error(
        `${en}: la línea ${String(e.linea)} cambió (se esperaba «${e.texto}» y hay «${normalizarLinea(original)}»). Revisa su explicación.`,
      );
    }
    if (!esLineaDeCodigo(original))
      throw new Error(`${en}: la línea ${String(e.linea)} no tiene código que explicar.`);
    if (e.explica.trim() === '' || e.explica.length > TOPES_LINEA_POR_LINEA.explicacion)
      throw new Error(
        `${en}: la explicación de la línea ${String(e.linea)} está vacía o es demasiado larga.`,
      );
    explicadas.set(e.linea, e);
  }

  const filas = punteros.map((texto, i): FilaPreparada => {
    const numero = i + 1;
    const codigo = esLineaDeCodigo(texto);
    const e = explicadas.get(numero);
    if (codigo && e === undefined)
      throw new Error(
        `${en}: la línea ${String(numero)} («${texto.trim()}») no tiene explicación.`,
      );
    // Misma cantidad de líneas comprobada arriba: siempre existe.
    const otra = corchetes[i] ?? '';
    return {
      numero,
      punteros: resaltar(texto),
      corchetes: otra === texto ? undefined : resaltar(otra),
      secundaria: !codigo,
      explicacion:
        e === undefined ? undefined : segmentosDe(e.explica, `${en}, línea ${String(numero)}`),
    };
  });
  return { archivo: def.archivo, filas };
}

export function prepararLineaPorLinea(
  def: DefinicionLineaPorLinea,
  id: string,
): { readonly titulo: string; readonly archivos: readonly ArchivoPreparado[] } {
  if (def.archivos.length === 0 || def.archivos.length > TOPES_LINEA_POR_LINEA.archivos)
    throw new Error(
      `LineaPorLinea «${id}»: entre 1 y ${String(TOPES_LINEA_POR_LINEA.archivos)} archivos.`,
    );
  return {
    titulo: def.titulo,
    archivos: def.archivos.map((a) => prepararArchivo(def.ejercicio, a, id)),
  };
}
