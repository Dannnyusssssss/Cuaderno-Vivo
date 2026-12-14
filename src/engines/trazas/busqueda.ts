// Trazas a mano de la búsqueda y de la tabla hash (2.3): «después de la línea N
// de Busqueda.cpp (la vez k), ¿cuánto vale izq?» o «después de la línea N de
// TablaLineal.cpp, ¿cuánto vale pos?». Las respuestas salen de los motores de
// búsqueda y de hash (pasosBusqueda y pasosHash, con su borde de validación) y
// las líneas, de los mismos mapas que usan los bloques vivos (lineasDeBusqueda y
// lineasDeHash): nada se escribe a mano.
//
// A diferencia de la ordenación, cada paso de estos motores es una ejecución
// distinta de su línea: dos pasos seguidos en `izq = med + 1;` son dos vueltas
// del while, y dos en `pos = (pos + 1) % m;`, dos casillas probadas. Por eso
// «la vez k» cuenta pasos, no rachas.

import { pasosBusqueda, type AlgoritmoBusqueda, type PasoBusqueda } from '../busqueda.ts';
import { pasosHash, type MetodoHash, type PasoHash, type TamanoTabla } from '../hash.ts';
import type { CodigoVariante } from '../escenarios/index.ts';
import { ARCHIVO_BUSQUEDA, RUTA_BUSQUEDA, lineasDeBusqueda } from '../../lib/lineas-busqueda.ts';
import { ARCHIVO_HASH, RUTA_HASH, lineasDeHash } from '../../lib/lineas-hash.ts';
import { leerArchivo } from '../../lib/ejercicios-cpp.ts';
import { fichasTraza } from '../../lib/practica.ts';
import type {
  GuiaPapelOrdenacion,
  PreguntaOrdenacionPreparada,
  TrazaOrdenacionPreparada,
} from './ordenacion.ts';

/**
 * Una variable del método (`izq`, `der`, `med`, `i` o `pos`), las celdas o
 * claves comparadas con x hasta ese paso (como las cuenta el bloque vivo), o lo
 * que guarda una casilla de la tabla hash.
 */
export type ConsultaBusqueda =
  | { readonly tipo: 'valor'; readonly variable: string }
  | { readonly tipo: 'comparaciones' }
  | { readonly tipo: 'casilla'; readonly casilla: number };

export interface PreguntaTrazaBusqueda {
  /** Después de ejecutar esta línea… */
  readonly despuesDeLinea: number;
  /** …la vez número `vez` que se ejecuta (por defecto, la primera). Cada paso cuenta. */
  readonly vez?: number;
  readonly consulta: ConsultaBusqueda;
  readonly pista: string;
  readonly errores?: readonly { readonly respuesta: string; readonly significa: string }[];
}

export interface DefinicionTrazaBusqueda {
  readonly titulo: string;
  /** Secuencial o binaria (la clave distingue este tipo de los de ordenación y mezcla). */
  readonly busqueda: AlgoritmoBusqueda;
  /** La lista (pasa por el borde del motor; para la binaria, ya ordenada, como pide el main). */
  readonly entrada: readonly number[];
  readonly buscado: number;
  readonly guia: GuiaPapelOrdenacion;
  readonly preguntas: readonly PreguntaTrazaBusqueda[];
}

export interface DefinicionTrazaHash {
  readonly titulo: string;
  /** Encadenamiento (TablaHash.cpp) o sondeo lineal (TablaLineal.cpp). */
  readonly hash: MetodoHash;
  readonly m: TamanoTabla;
  /** Las claves, insertadas en orden (pasan por el borde del motor). */
  readonly claves: readonly number[];
  readonly buscada: number;
  readonly guia: GuiaPapelOrdenacion;
  readonly preguntas: readonly PreguntaTrazaBusqueda[];
}

/** Un paso con su número de línea y lo que valen las variables justo después. */
interface PasoNumerado {
  readonly numero: number;
  readonly variables: Readonly<Record<string, number | null>>;
  /** Respuesta a «¿qué hay en la casilla k?» (vacío si la casilla está libre). */
  readonly casilla: (k: number) => readonly number[];
}

/** El paso justo después de la `vez`-ésima ejecución de la línea (cada paso cuenta). */
export function pasoTrasEjecucion<T extends { readonly numero: number }>(
  pasos: readonly T[],
  linea: number,
  vez = 1,
): T | undefined {
  return pasos.filter((p) => p.numero === linea)[vez - 1];
}

/** Del primer renglón que empieza con `cabecera` al «}» que cierra el último método pedido. */
export function tramoDelArchivo(
  texto: string,
  archivo: string,
  cabecera: string,
  ultimo: string,
): { desde: number; hasta: number } {
  const lineas = texto.split('\n');
  const inicio = lineas.findIndex((l) => l.includes(cabecera) && /^\S/.test(l));
  const deUltimo = lineas.findIndex((l) => l.includes(ultimo) && /^\S/.test(l));
  if (inicio === -1 || deUltimo === -1) throw new Error(`${archivo}: no se encuentra el método.`);
  const cierre = lineas.findIndex((l, i) => i > deUltimo && l.trimEnd() === '}');
  if (cierre === -1) throw new Error(`${archivo}: el método no se cierra.`);
  return { desde: inicio + 1, hasta: cierre + 1 };
}

/** Lo que valen izq, der, med o i después de cada paso del motor de búsqueda. */
function numerarBusqueda(
  algoritmo: AlgoritmoBusqueda,
  pasos: readonly PasoBusqueda[],
  numeroDe: ReadonlyMap<string, number>,
  id: string,
): PasoNumerado[] {
  let izq: number | null = null;
  let der: number | null = null;
  let med: number | null = null;
  return pasos.map((p) => {
    const numero = numeroDe.get(p.linea);
    if (numero === undefined)
      throw new Error(`traza «${id}»: la línea «${p.linea}» no tiene número.`);
    let variables: Record<string, number | null>;
    if (algoritmo === 'binaria') {
      // Las marcas del paso son las de antes de la línea: izq y der cambian con ella.
      if (p.linea === 'ini') {
        izq = p.marcas['izq'] ?? null;
        der = p.marcas['der'] ?? null;
      }
      if (p.marcas['med'] !== undefined) med = p.marcas['med'];
      // med vive dentro del while: en el return -1 ya no existe.
      if (p.linea === 'fin') med = null;
      if (p.linea === 'izq' && med !== null) izq = med + 1;
      if (p.linea === 'der' && med !== null) der = med - 1;
      variables = { izq, der, med, comparaciones: p.comparaciones };
    } else {
      variables = { i: p.marcas['i'] ?? null, comparaciones: p.comparaciones };
    }
    return { numero, variables, casilla: () => [] };
  });
}

/**
 * Lo que vale pos después de cada paso del motor de hash (null si el método no
 * la usa en esa línea) y las claves comparadas con x desde que empezó la búsqueda.
 */
function numerarHash(
  metodo: MetodoHash,
  m: number,
  pasos: readonly PasoHash[],
  numeroDe: ReadonlyMap<string, number>,
  id: string,
): PasoNumerado[] {
  // Las líneas que comparan una clave con x: «no es» y el acierto.
  const comparan = metodo === 'encadenamiento' ? ['avanza', 'ret'] : ['salta', 'ret'];
  // Las que avanzan pos después de mirar la casilla activa.
  const avanzan = ['sigue', 'salta'];
  // En TablaHash.cpp, pos solo existe en insertar.
  const conPos =
    metodo === 'encadenamiento'
      ? ['hash', 'enlaza']
      : ['hash', 'sigue', 'guarda', 'busca', 'salta', 'vacio', 'ret'];
  let buscando = false;
  let comparaciones = 0;
  return pasos.map((p) => {
    const numero = numeroDe.get(p.linea);
    if (numero === undefined)
      throw new Error(`traza «${id}»: la línea «${p.linea}» no tiene número.`);
    if (p.linea === 'busca') buscando = true;
    if (buscando && comparan.includes(p.linea)) comparaciones += 1;
    let pos: number | null = null;
    if (conPos.includes(p.linea) && p.activa !== null) {
      pos = avanzan.includes(p.linea) ? (p.activa + 1) % m : p.activa;
    }
    const variables = { pos, comparaciones: buscando ? comparaciones : null };
    const casilla = (k: number): readonly number[] => {
      if (metodo === 'encadenamiento') return p.listas[k] ?? [];
      const clave = p.casillas[k];
      return clave === null || clave === undefined ? [] : [clave];
    };
    return { numero, variables, casilla };
  });
}

interface Contexto {
  readonly id: string;
  readonly pasos: readonly PasoNumerado[];
  readonly desde: number;
  readonly hasta: number;
  readonly donde: string;
  /** «celdas» (búsqueda) o «claves» (hash), para la pregunta de comparaciones. */
  readonly comparadas: string;
  readonly m?: number;
  readonly encadenamiento?: boolean;
}

function prepararPreguntas(
  preguntas: readonly PreguntaTrazaBusqueda[],
  ctx: Contexto,
): PreguntaOrdenacionPreparada[] {
  return preguntas.map((p, k): PreguntaOrdenacionPreparada => {
    const en = `traza «${ctx.id}», pregunta ${String(k + 1)}`;
    if (p.pista.trim() === '') throw new Error(`${en}: no tiene pista.`);
    if (p.vez !== undefined && !(Number.isSafeInteger(p.vez) && p.vez >= 1)) {
      throw new Error(`${en}: «vez» debe ser un entero desde 1.`);
    }
    if (p.despuesDeLinea < ctx.desde || p.despuesDeLinea > ctx.hasta) {
      throw new Error(`${en}: la línea ${String(p.despuesDeLinea)} no está en ${ctx.donde}.`);
    }
    const paso = pasoTrasEjecucion(ctx.pasos, p.despuesDeLinea, p.vez);
    if (paso === undefined) {
      throw new Error(`${en}: la línea ${String(p.despuesDeLinea)} no se ejecuta esa vez.`);
    }
    const vez = p.vez !== undefined && p.vez > 1 ? ` (la vez ${String(p.vez)})` : '';
    const momento = `Después de la línea ${String(p.despuesDeLinea)}${vez}`;
    let texto: string;
    let respuesta: string;
    const { consulta } = p;
    if (consulta.tipo === 'valor') {
      const { variable } = consulta;
      if (variable === 'comparaciones') {
        throw new Error(`${en}: las comparaciones se piden con «tipo: comparaciones».`);
      }
      if (!Object.hasOwn(paso.variables, variable)) {
        throw new Error(`${en}: «${variable}» no existe en ese paso.`);
      }
      const valor = paso.variables[variable];
      if (valor === null || valor === undefined) {
        throw new Error(`${en}: «${variable}» todavía no tiene valor en ese paso.`);
      }
      texto = `${momento}: ¿cuánto vale ${variable}?`;
      respuesta = String(valor);
    } else if (consulta.tipo === 'comparaciones') {
      const valor = paso.variables['comparaciones'];
      if (valor === null || valor === undefined) {
        throw new Error(`${en}: en ese paso todavía no se busca.`);
      }
      texto = `${momento}: ¿con cuántas ${ctx.comparadas} se comparó x hasta ahí?`;
      respuesta = String(valor);
    } else {
      const { casilla } = consulta;
      if (ctx.m === undefined) throw new Error(`${en}: solo la tabla hash tiene casillas.`);
      if (!(Number.isSafeInteger(casilla) && casilla >= 0 && casilla < ctx.m)) {
        throw new Error(`${en}: la casilla ${String(casilla)} no está en la tabla.`);
      }
      const claves = paso.casilla(casilla);
      if (claves.length === 0) throw new Error(`${en}: la casilla ${String(casilla)} está libre.`);
      texto = ctx.encadenamiento
        ? `${momento}: ¿qué claves hay en la lista de la casilla ${String(casilla)}? Escríbelas de la cabeza al final, separadas por espacios (por ejemplo «1 2 3»).`
        : `${momento}: ¿qué clave hay en la casilla ${String(casilla)}?`;
      respuesta = claves.join(' ');
    }
    const esperada = fichasTraza(respuesta);
    const errores: Record<string, string> = {};
    for (const e of p.errores ?? []) {
      const fichas = fichasTraza(e.respuesta);
      if (fichas === esperada) throw new Error(`${en}: un error típico es la respuesta correcta.`);
      if (Object.hasOwn(errores, fichas))
        throw new Error(`${en}: dos errores típicos dicen lo mismo.`);
      errores[fichas] = e.significa;
    }
    return {
      texto,
      esperada,
      respuesta,
      cadena: false,
      expresion: false,
      pista: p.pista,
      errores,
      linea: p.despuesDeLinea,
    };
  });
}

function comprobarComun(
  def: { readonly titulo: string; readonly preguntas: readonly unknown[] },
  id: string,
) {
  if (def.titulo.trim() === '') throw new Error(`traza «${id}»: no tiene título.`);
  if (def.preguntas.length === 0) throw new Error(`traza «${id}»: no tiene preguntas.`);
}

/** Prepara una traza de búsqueda en el build: corre el motor y calcula cada respuesta. */
export function prepararDefinicionBusqueda(
  def: DefinicionTrazaBusqueda,
  id: string,
): TrazaOrdenacionPreparada {
  comprobarComun(def, id);
  const ordenada = def.entrada.every((v, i) => i === 0 || v >= (def.entrada[i - 1] ?? v));
  if (def.busqueda === 'binaria' && !ordenada) {
    // El motor buscaría en una copia ordenada; el main del ejercicio la rechaza.
    throw new Error(`traza «${id}»: la binaria pide la lista ordenada de menor a mayor.`);
  }
  const lineas = lineasDeBusqueda(def.busqueda);
  const numeroDe = new Map(lineas.map((l) => [l.nombre, l.numero]));
  const texto = leerArchivo(RUTA_BUSQUEDA, ARCHIVO_BUSQUEDA);
  const cabecera = `int Busqueda::${def.busqueda}(`;
  const { desde, hasta } = tramoDelArchivo(texto, ARCHIVO_BUSQUEDA, cabecera, cabecera);
  // El motor valida la entrada con sus topes: una entrada inválida detiene el build.
  const pasos = numerarBusqueda(
    def.busqueda,
    pasosBusqueda(def.busqueda, [...def.entrada], def.buscado),
    numeroDe,
    id,
  );
  const preguntas = prepararPreguntas(def.preguntas, {
    id,
    pasos,
    desde,
    hasta,
    donde: def.busqueda,
    comparadas: 'celdas',
  });
  const codigo: CodigoVariante = {
    tipo: 'archivo',
    ejercicio: RUTA_BUSQUEDA,
    archivo: ARCHIVO_BUSQUEDA,
    desde,
    hasta,
  };
  return { titulo: def.titulo, guia: def.guia, codigo, preguntas };
}

/** Prepara una traza de tabla hash en el build: corre el motor y calcula cada respuesta. */
export function prepararDefinicionHash(
  def: DefinicionTrazaHash,
  id: string,
): TrazaOrdenacionPreparada {
  comprobarComun(def, id);
  const archivo = ARCHIVO_HASH[def.hash];
  const clase = def.hash === 'encadenamiento' ? 'TablaHash' : 'TablaLineal';
  const lineas = lineasDeHash(def.hash);
  const numeroDe = new Map(lineas.map((l) => [l.nombre, l.numero]));
  const texto = leerArchivo(RUTA_HASH, archivo);
  // Se muestra de insertar al cierre de buscar: el constructor queda fuera.
  const { desde, hasta } = tramoDelArchivo(
    texto,
    archivo,
    `${clase}::insertar(`,
    `${clase}::buscar(`,
  );
  const pasos = numerarHash(
    def.hash,
    def.m,
    pasosHash(def.hash, def.m, [...def.claves], def.buscada),
    numeroDe,
    id,
  );
  const preguntas = prepararPreguntas(def.preguntas, {
    id,
    pasos,
    desde,
    hasta,
    donde: archivo,
    comparadas: 'claves',
    m: def.m,
    encadenamiento: def.hash === 'encadenamiento',
  });
  const codigo: CodigoVariante = { tipo: 'archivo', ejercicio: RUTA_HASH, archivo, desde, hasta };
  return { titulo: def.titulo, guia: def.guia, codigo, preguntas };
}
