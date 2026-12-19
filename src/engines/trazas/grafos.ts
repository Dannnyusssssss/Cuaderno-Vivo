// Trazas a mano de los grafos (2.5): «después de la línea N de GrafoLista.cpp
// (la vez k), ¿qué hay en la cola?», «¿cuánto vale f[D]?» o «¿qué vértices están
// en S?». Las respuestas salen de los motores de grafos (pasosBfs, pasosDfs y
// pasosDijkstra, con su borde de validación) y las líneas, del mismo mapa que
// usan los bloques vivos (lineasDeGrafo): nada se escribe a mano.
//
// En estos motores cada paso es una sola ejecución de su línea, pero no todas
// las líneas tienen un paso cada vez que el programa las ejecuta: el if de
// «ya visto» o el de «relajar» solo dan paso cuando no se entra, y el while de
// la cola no da paso antes de la primera vuelta. Por eso solo se pregunta
// después de las líneas en que el motor y el programa cuentan igual (LINEAS_EXACTAS):
// así «la vez k» es la k-ésima vez que el programa ejecuta esa línea.

import { pasosBfs, pasosDfs } from '../recorridos-grafo.ts';
import { pasosDijkstra } from '../dijkstra.ts';
import { comprobarGrafo, type EntradaGrafo } from '../grafo-comun.ts';
import type { CodigoVariante } from '../escenarios/index.ts';
import { ARCHIVO_DE_GRAFO, RUTA_GRAFO, lineasDeGrafo } from '../../lib/lineas-grafos.ts';
import { leerArchivo } from '../../lib/ejercicios-cpp.ts';
import { fichasTraza } from '../../lib/practica.ts';
import { tramoDelArchivo } from './busqueda.ts';
import type {
  GuiaPapelOrdenacion,
  PreguntaOrdenacionPreparada,
  TrazaOrdenacionPreparada,
} from './ordenacion.ts';

/** Los algoritmos que tienen trazas: los dos recorridos (GrafoLista.cpp) y Dijkstra (GrafoMatriz.cpp). */
export type AlgoritmoTrazaGrafo = 'bfs' | 'dfs' | 'dijkstra';

/** Lo que se pregunta en ese paso. `vertice` es la etiqueta de un vértice del grafo. */
export type ConsultaGrafo =
  /** BFS: la cola, del frente al final. */
  | { readonly tipo: 'cola' }
  /** BFS: los visitados (los que salieron de la cola); DFS: los descubiertos, en orden. */
  | { readonly tipo: 'orden' }
  /** BFS: nivel[v]. */
  | { readonly tipo: 'nivel'; readonly vertice: string }
  /** BFS y DFS: padre[v]. */
  | { readonly tipo: 'padre'; readonly vertice: string }
  /** DFS: las llamadas abiertas de dfsVisitar, de la primera a la última (solo al descubrir). */
  | { readonly tipo: 'pila' }
  /** DFS: d[v] y f[v]. */
  | { readonly tipo: 'descubre'; readonly vertice: string }
  | { readonly tipo: 'termina'; readonly vertice: string }
  /** Dijkstra: d[v], pi[v] y los vértices de S. */
  | { readonly tipo: 'distancia'; readonly vertice: string }
  | { readonly tipo: 'predecesor'; readonly vertice: string }
  | { readonly tipo: 'definitivos' };

export interface PreguntaTrazaGrafo {
  /** Después de ejecutar esta línea… */
  readonly despuesDeLinea: number;
  /** …la vez número `vez` (por defecto, la primera). */
  readonly vez?: number;
  readonly consulta: ConsultaGrafo;
  readonly pista: string;
  readonly errores?: readonly { readonly respuesta: string; readonly significa: string }[];
}

export interface DefinicionTrazaGrafo {
  readonly titulo: string;
  /** El algoritmo (la clave distingue este tipo de los demás del registro). */
  readonly grafo: AlgoritmoTrazaGrafo;
  /** El grafo, en el formato de los ejemplos (pasa por el borde del motor). */
  readonly entrada: EntradaGrafo;
  readonly origen: string;
  /** Cabecera del primer método que se muestra, tal como empieza en la columna 0… */
  readonly desde: string;
  /** …y la del último: se muestra hasta su llave de cierre. */
  readonly hasta: string;
  readonly guia: GuiaPapelOrdenacion;
  readonly preguntas: readonly PreguntaTrazaGrafo[];
}

/**
 * Las líneas tras las que se puede preguntar: el motor da un paso cada vez que
 * el programa las ejecuta, y el estado de ese paso es el de justo después.
 */
export const LINEAS_EXACTAS: Readonly<Record<AlgoritmoTrazaGrafo, readonly string[]>> = {
  bfs: ['bfs.encolaOrigen', 'bfs.desencola', 'bfs.encolaVecino'],
  dfs: ['dfsVisitar.descubre', 'dfsVisitar.termina'],
  dijkstra: ['dijkstra.inicio', 'dijkstra.elige', 'dijkstra.fila'],
};

/** Las consultas de cada algoritmo. */
const CONSULTAS: Readonly<Record<AlgoritmoTrazaGrafo, readonly ConsultaGrafo['tipo'][]>> = {
  bfs: ['cola', 'orden', 'nivel', 'padre'],
  dfs: ['pila', 'orden', 'padre', 'descubre', 'termina'],
  dijkstra: ['distancia', 'predecesor', 'definitivos'],
};

/** Lo que hace falta de un paso para responder, sea cual sea el algoritmo. */
interface PasoGrafoNumerado {
  /** Nombre de la línea del motor (null en el resumen final). */
  readonly linea: string | null;
  readonly cola?: readonly number[];
  readonly pila?: readonly number[];
  readonly orden?: readonly number[];
  readonly nivel?: readonly (number | null)[];
  readonly padre?: readonly (number | null)[];
  readonly d?: readonly (number | null)[];
  readonly f?: readonly (number | null)[];
  readonly pi?: readonly (number | null)[];
  readonly definitivo?: readonly boolean[];
}

function pasosDe(def: DefinicionTrazaGrafo): PasoGrafoNumerado[] {
  // Cada motor valida el grafo y el origen con sus topes: una entrada inválida detiene el build.
  if (def.grafo === 'bfs') return pasosBfs(def.entrada, def.origen);
  if (def.grafo === 'dfs') return pasosDfs(def.entrada, def.origen);
  return pasosDijkstra(def.entrada, def.origen);
}

/** El paso de la `vez`-ésima ejecución de la línea, o undefined si no se ejecuta tantas veces. */
export function pasoDeLinea<T extends { readonly linea: string | null }>(
  pasos: readonly T[],
  linea: string,
  vez = 1,
): T | undefined {
  return pasos.filter((p) => p.linea === linea)[vez - 1];
}

function prepararPreguntas(
  def: DefinicionTrazaGrafo,
  id: string,
  pasos: readonly PasoGrafoNumerado[],
  desde: number,
  hasta: number,
): PreguntaOrdenacionPreparada[] {
  const { archivo, lineas } = lineasDeGrafo(def.grafo);
  const exactas = new Map(
    lineas.filter((l) => LINEAS_EXACTAS[def.grafo].includes(l.nombre)).map((l) => [l.numero, l]),
  );
  // Los vértices, en el orden del motor (alfabético): su índice es su posición.
  const vertices = comprobarGrafo(def.entrada).vertices;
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
    const linea = exactas.get(p.despuesDeLinea);
    if (linea === undefined) {
      throw new Error(
        `${en}: después de la línea ${String(p.despuesDeLinea)} no se pregunta (el motor no la cuenta como el programa).`,
      );
    }
    const paso = pasoDeLinea(pasos, linea.nombre, p.vez);
    if (paso === undefined) {
      throw new Error(`${en}: la línea ${String(p.despuesDeLinea)} no se ejecuta esa vez.`);
    }
    const { consulta } = p;
    if (!CONSULTAS[def.grafo].includes(consulta.tipo)) {
      throw new Error(`${en}: en ${def.grafo} no se pregunta por «${consulta.tipo}».`);
    }
    const indice = (etiqueta: string): number => {
      const i = vertices.indexOf(etiqueta);
      if (i < 0) throw new Error(`${en}: el grafo no tiene el vértice «${etiqueta}».`);
      return i;
    };
    // Un índice sin vértice detiene el build: nunca se publica una respuesta inventada.
    const letra = (i: number): string => {
      const v = vertices[i];
      if (v === undefined)
        throw new Error(`${en}: el motor dio un vértice que no existe (${String(i)}).`);
      return v;
    };
    const letras = (ids: readonly number[] | undefined, que: string): string => {
      if (ids === undefined || ids.length === 0) throw new Error(`${en}: ${que} está vacía.`);
      return ids.map(letra).join(' ');
    };
    const valor = (
      arreglo: readonly (number | null)[] | undefined,
      etiqueta: string,
      que: string,
    ): number => {
      const x = arreglo?.[indice(etiqueta)];
      if (x === null || x === undefined) {
        throw new Error(`${en}: ${que}[${etiqueta}] todavía no tiene valor en ese paso.`);
      }
      return x;
    };
    const vez = p.vez !== undefined && p.vez > 1 ? ` (la vez ${String(p.vez)})` : '';
    const momento = `Después de la línea ${String(p.despuesDeLinea)}${vez}`;
    const separadas = 'Escribe las letras separadas por espacios.';
    let texto: string;
    let respuesta: string;
    switch (consulta.tipo) {
      case 'cola':
        texto = `${momento}: ¿qué hay en la cola, del frente al final? ${separadas}`;
        respuesta = letras(paso.cola, 'la cola');
        break;
      case 'orden':
        texto =
          def.grafo === 'bfs'
            ? `${momento}: ¿qué vértices salieron ya de la cola, en orden? ${separadas}`
            : `${momento}: ¿qué vértices se descubrieron ya, en orden? ${separadas}`;
        respuesta = letras(paso.orden, 'el orden');
        break;
      case 'pila':
        if (linea.nombre !== 'dfsVisitar.descubre') {
          throw new Error(`${en}: la pila de llamadas se pregunta solo al descubrir un vértice.`);
        }
        texto = `${momento}: ¿qué llamadas de dfsVisitar están abiertas, de la primera a la última? Escribe el u de cada una, separadas por espacios.`;
        respuesta = letras(paso.pila, 'la pila');
        break;
      case 'nivel':
        texto = `${momento}: ¿cuánto vale nivel[${consulta.vertice}]?`;
        respuesta = String(valor(paso.nivel, consulta.vertice, 'nivel'));
        break;
      case 'padre':
        texto = `${momento}: ¿quién es padre[${consulta.vertice}]? Escribe su letra.`;
        respuesta = letra(valor(paso.padre, consulta.vertice, 'padre'));
        break;
      case 'descubre':
        texto = `${momento}: ¿cuánto vale d[${consulta.vertice}]?`;
        respuesta = String(valor(paso.d, consulta.vertice, 'd'));
        break;
      case 'termina':
        texto = `${momento}: ¿cuánto vale f[${consulta.vertice}]?`;
        respuesta = String(valor(paso.f, consulta.vertice, 'f'));
        break;
      case 'distancia':
        texto = `${momento}: ¿cuánto vale d[${consulta.vertice}]?`;
        respuesta = String(valor(paso.d, consulta.vertice, 'd'));
        break;
      case 'predecesor':
        texto = `${momento}: ¿quién es pi[${consulta.vertice}]? Escribe su letra.`;
        respuesta = letra(valor(paso.pi, consulta.vertice, 'pi'));
        break;
      case 'definitivos': {
        texto = `${momento}: ¿qué vértices están en S (con S[v] en true)? Escríbelos en orden alfabético, separados por espacios.`;
        const enS = (paso.definitivo ?? []).flatMap((x, i) => (x ? [i] : []));
        respuesta = letras(enS, 'S');
        break;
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

/** Prepara una traza de grafo en el build: corre el motor y calcula cada respuesta. */
export function prepararDefinicionGrafo(
  def: DefinicionTrazaGrafo,
  id: string,
): TrazaOrdenacionPreparada {
  if (def.titulo.trim() === '') throw new Error(`traza «${id}»: no tiene título.`);
  if (def.preguntas.length === 0) throw new Error(`traza «${id}»: no tiene preguntas.`);
  const archivo = ARCHIVO_DE_GRAFO[def.grafo];
  const ruta = RUTA_GRAFO[archivo];
  const { desde, hasta } = tramoDelArchivo(
    leerArchivo(ruta, archivo),
    archivo,
    def.desde,
    def.hasta,
  );
  const pasos = pasosDe(def);
  const preguntas = prepararPreguntas(def, id, pasos, desde, hasta);
  const codigo: CodigoVariante = { tipo: 'archivo', ejercicio: ruta, archivo, desde, hasta };
  return { titulo: def.titulo, guia: def.guia, codigo, preguntas };
}
