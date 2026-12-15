// Trazas a mano de los árboles (2.4): «después de la línea N de ABB.cpp (la vez
// k), ¿qué clave hay en la raíz?», «¿cuánto vale el fe del 50?» o «¿qué claves
// tiene el nodo del 30?». Las respuestas salen de los motores de árboles
// (pasosAbb, pasosAvl y pasosArbolB, con su borde de validación) y las líneas,
// del mismo mapa que usan los bloques vivos (lineasDeArbol): nada se escribe a
// mano.
//
// En estos motores, una ejecución de una línea puede durar varios pasos: al
// quitar una hoja, el bloque muestra el nodo marcado y después el árbol sin él,
// los dos en la línea del caso. Por eso «la vez k» cuenta rachas (pasos
// seguidos en la misma línea), como en las trazas de ordenación, y la respuesta
// es la del último paso de la racha. Una racha no puede juntar dos llamadas
// distintas de la recursión (dos pasos seguidos en `r->setIzq(eliminar(…))`,
// uno por nivel): en el árbol binario todos sus pasos tienen el mismo r, y en el
// árbol B la racha es de un solo paso. Si no, el build se detiene.

import { pasosAbb, type NodoBinario } from '../abb.ts';
import { pasosAvl } from '../avl.ts';
import { pasosArbolB, type NodoMulti, type OrdenArbolB } from '../arbol-b.ts';
import type { OperacionClave } from '../arbol-comun.ts';
import type { CodigoVariante } from '../escenarios/index.ts';
import {
  ARCHIVO_ARBOL,
  RUTA_ARBOL,
  lineasDeArbol,
  type ArbolConCpp,
} from '../../lib/lineas-arboles.ts';
import { leerArchivo } from '../../lib/ejercicios-cpp.ts';
import { fichasTraza } from '../../lib/practica.ts';
import { tramoDelArchivo } from './busqueda.ts';
import type {
  GuiaPapelOrdenacion,
  PreguntaOrdenacionPreparada,
  TrazaOrdenacionPreparada,
} from './ordenacion.ts';

/**
 * Lo que se pregunta del árbol en ese paso: la raíz (su clave o, en el árbol B,
 * sus claves), el preorden (que fija la forma de un árbol binario de búsqueda),
 * el factor de equilibrio de un nodo o las claves del nodo de un árbol B que
 * tiene una clave.
 */
export type ConsultaArbol =
  | { readonly tipo: 'raiz' }
  | { readonly tipo: 'preorden' }
  | { readonly tipo: 'fe'; readonly clave: number }
  | { readonly tipo: 'nodo'; readonly clave: number };

export interface PreguntaTrazaArbol {
  /** Después de ejecutar esta línea… */
  readonly despuesDeLinea: number;
  /** …la vez número `vez` (por defecto, la primera). Cuenta rachas, no pasos. */
  readonly vez?: number;
  readonly consulta: ConsultaArbol;
  readonly pista: string;
  readonly errores?: readonly { readonly respuesta: string; readonly significa: string }[];
}

export interface DefinicionTrazaArbol {
  readonly titulo: string;
  /** El árbol del ejercicio (la clave distingue este tipo de los demás del registro). */
  readonly arbol: ArbolConCpp;
  /** Orden del árbol B (solo en el árbol B). */
  readonly m?: OrdenArbolB;
  /** Las claves, insertadas en orden (pasan por el borde del motor). */
  readonly claves: readonly number[];
  /** Las operaciones después de construir el árbol (pasan por el borde del motor). */
  readonly operaciones?: readonly OperacionClave[];
  /** Cabecera del primer método que se muestra, tal como empieza en la columna 0… */
  readonly desde: string;
  /** …y la del último: se muestra hasta su llave de cierre. */
  readonly hasta: string;
  readonly guia: GuiaPapelOrdenacion;
  readonly preguntas: readonly PreguntaTrazaArbol[];
}

/** Un paso con su número de línea (−1 en los de resumen) y lo que hace falta para responder. */
interface PasoArbolNumerado {
  readonly numero: number;
  /** Árbol binario (ABB y AVL): la foto y el nodo r de la llamada. */
  readonly binario?: NodoBinario | null;
  readonly r?: number | string | undefined;
  /** Árbol B: la foto. */
  readonly multi?: NodoMulti;
}

function numerar(def: DefinicionTrazaArbol, id: string): PasoArbolNumerado[] {
  const numeroDe = new Map(lineasDeArbol(def.arbol).map((l) => [l.nombre, l.numero]));
  const numero = (linea: string | null): number => {
    if (linea === null) return -1;
    const n = numeroDe.get(linea);
    if (n === undefined) throw new Error(`traza «${id}»: la línea «${linea}» no tiene número.`);
    return n;
  };
  const operaciones = [...(def.operaciones ?? [])];
  if (def.arbol === 'arbol-b') {
    if (def.m === undefined) throw new Error(`traza «${id}»: el árbol B necesita su orden m.`);
    return pasosArbolB(def.m, [...def.claves], operaciones).map((p) => ({
      numero: numero(p.linea),
      multi: p.arbol,
    }));
  }
  if (def.m !== undefined) throw new Error(`traza «${id}»: solo el árbol B tiene orden.`);
  // El motor valida las claves y las operaciones con sus topes: una entrada inválida detiene el build.
  const pasos =
    def.arbol === 'abb'
      ? pasosAbb([...def.claves], operaciones)
      : pasosAvl([...def.claves], operaciones);
  return pasos.map((p) => ({ numero: numero(p.linea), binario: p.arbol, r: p.variables['r'] }));
}

/**
 * La racha de la `vez`-ésima ejecución de la línea (pasos seguidos en ella), o
 * undefined si la línea no se ejecuta tantas veces.
 */
export function rachaDeLinea<T extends { readonly numero: number }>(
  pasos: readonly T[],
  linea: number,
  vez = 1,
): T[] | undefined {
  let rachas = 0;
  for (let i = 0; i < pasos.length; i += 1) {
    if (pasos[i]?.numero !== linea || pasos[i - 1]?.numero === linea) continue;
    rachas += 1;
    if (rachas === vez) {
      const racha: T[] = [];
      for (let j = i; j < pasos.length && pasos[j]?.numero === linea; j += 1) {
        const paso = pasos[j];
        if (paso !== undefined) racha.push(paso);
      }
      return racha;
    }
  }
  return undefined;
}

function preorden(n: NodoBinario | null): number[] {
  return n === null ? [] : [n.clave, ...preorden(n.izq), ...preorden(n.der)];
}

function nodosBinarios(n: NodoBinario | null): NodoBinario[] {
  return n === null ? [] : [n, ...nodosBinarios(n.izq), ...nodosBinarios(n.der)];
}

function nodosMulti(n: NodoMulti): NodoMulti[] {
  return [n, ...(n.hijos ?? []).flatMap(nodosMulti)];
}

const conSigno = (n: number): string => (n > 0 ? `+${String(n)}` : String(n));

function prepararPreguntas(
  def: DefinicionTrazaArbol,
  id: string,
  pasos: readonly PasoArbolNumerado[],
  desde: number,
  hasta: number,
): PreguntaOrdenacionPreparada[] {
  const archivo = ARCHIVO_ARBOL[def.arbol];
  const esB = def.arbol === 'arbol-b';
  const vistas = new Set<string>();
  return def.preguntas.map((p, k): PreguntaOrdenacionPreparada => {
    const en = `traza «${id}», pregunta ${String(k + 1)}`;
    if (p.pista.trim() === '') throw new Error(`${en}: no tiene pista.`);
    const clave = JSON.stringify([p.despuesDeLinea, p.vez ?? 1, p.consulta]);
    if (vistas.has(clave)) throw new Error(`${en}: repite una pregunta anterior.`);
    vistas.add(clave);
    if (p.vez !== undefined && !(Number.isSafeInteger(p.vez) && p.vez >= 1)) {
      throw new Error(`${en}: «vez» debe ser un entero desde 1.`);
    }
    if (p.despuesDeLinea < desde || p.despuesDeLinea > hasta) {
      throw new Error(
        `${en}: la línea ${String(p.despuesDeLinea)} no está en lo que se muestra de ${archivo}.`,
      );
    }
    const racha = rachaDeLinea(pasos, p.despuesDeLinea, p.vez);
    const paso = racha?.at(-1);
    if (racha === undefined || paso === undefined) {
      throw new Error(`${en}: la línea ${String(p.despuesDeLinea)} no se ejecuta esa vez.`);
    }
    // Una racha es una sola ejecución: no junta dos llamadas de la recursión.
    if (esB ? racha.length !== 1 : racha.some((q) => q.r !== paso.r)) {
      throw new Error(
        `${en}: esa racha de la línea ${String(p.despuesDeLinea)} junta dos llamadas distintas.`,
      );
    }
    const vez = p.vez !== undefined && p.vez > 1 ? ` (la vez ${String(p.vez)})` : '';
    const momento = `Después de la línea ${String(p.despuesDeLinea)}${vez}`;
    const enOrden = 'Escríbelas en orden, separadas por espacios.';
    const { consulta } = p;
    let texto: string;
    let respuesta: string;
    if (esB) {
      const raiz = paso.multi;
      if (raiz === undefined) throw new Error(`${en}: el paso no tiene árbol.`);
      if (consulta.tipo === 'raiz') {
        if (raiz.claves.length === 0) throw new Error(`${en}: la raíz está vacía.`);
        texto = `${momento}: ¿qué claves tiene la raíz? ${enOrden}`;
        respuesta = raiz.claves.join(' ');
      } else if (consulta.tipo === 'nodo') {
        const con = nodosMulti(raiz).filter((n) => n.claves.includes(consulta.clave));
        const [nodo] = con;
        if (nodo === undefined || con.length !== 1) {
          throw new Error(`${en}: el ${String(consulta.clave)} no está en un solo nodo.`);
        }
        texto = `${momento}: ¿qué claves tiene el nodo del ${String(consulta.clave)}? ${enOrden}`;
        respuesta = nodo.claves.join(' ');
      } else {
        throw new Error(`${en}: en el árbol B se pregunta por la raíz o por un nodo.`);
      }
    } else {
      const raiz = paso.binario ?? null;
      if (raiz === null) throw new Error(`${en}: el árbol está vacío en ese paso.`);
      if (consulta.tipo === 'raiz') {
        texto = `${momento}: ¿qué clave hay en la raíz?`;
        respuesta = String(raiz.clave);
      } else if (consulta.tipo === 'preorden') {
        texto = `${momento}: escribe el preorden del árbol (raíz, izquierdo, derecho), separado por espacios.`;
        respuesta = preorden(raiz).join(' ');
      } else if (consulta.tipo === 'fe') {
        const con = nodosBinarios(raiz).filter((n) => n.clave === consulta.clave);
        const [nodo] = con;
        if (nodo === undefined || con.length !== 1) {
          throw new Error(`${en}: el ${String(consulta.clave)} no está en un solo nodo.`);
        }
        texto = `${momento}: ¿cuánto vale el fe del ${String(consulta.clave)}?`;
        respuesta = conSigno(nodo.fe);
      } else {
        throw new Error(`${en}: en un árbol binario se pregunta por la raíz, el preorden o un fe.`);
      }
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

/** Prepara una traza de árbol en el build: corre el motor y calcula cada respuesta. */
export function prepararDefinicionArbol(
  def: DefinicionTrazaArbol,
  id: string,
): TrazaOrdenacionPreparada {
  if (def.titulo.trim() === '') throw new Error(`traza «${id}»: no tiene título.`);
  if (def.preguntas.length === 0) throw new Error(`traza «${id}»: no tiene preguntas.`);
  const archivo = ARCHIVO_ARBOL[def.arbol];
  const ruta = RUTA_ARBOL[def.arbol];
  const { desde, hasta } = tramoDelArchivo(
    leerArchivo(ruta, archivo),
    archivo,
    def.desde,
    def.hasta,
  );
  const pasos = numerar(def, id);
  const preguntas = prepararPreguntas(def, id, pasos, desde, hasta);
  const codigo: CodigoVariante = { tipo: 'archivo', ejercicio: ruta, archivo, desde, hasta };
  return { titulo: def.titulo, guia: def.guia, codigo, preguntas };
}
