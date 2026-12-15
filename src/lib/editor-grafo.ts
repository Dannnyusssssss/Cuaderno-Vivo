// Editor «Tu grafo» (Hito 7, Unidad 2.5; DESIGN.md §5, fila «Tu grafo»): el
// estado del grafo que arma el lector y las operaciones que lo cambian. Sin caja
// de texto libre: se escribe solo la etiqueta de un vértice y el peso de una
// arista; los extremos salen de dos selectores y «Dirigido» de un interruptor.
// Todo pasa por el borde de src/lib/validation.ts y, al usar el grafo, por la
// comprobación del motor (comprobarGrafo). Nada se guarda.
//
// Lógica pura: sin DOM. Cada operación devuelve un estado nuevo y congelado (o
// un error en lenguaje humano que dice el porqué) y nunca cambia el de entrada.

import { esObjetoPlano, propia } from '../engines/arbol-comun.ts';
import {
  ErrorGrafo,
  TOPES_GRAFO,
  comprobarGrafo,
  type EjemploGrafo,
  type EntradaArista,
  type EntradaGrafo,
} from '../engines/grafo-comun.ts';
import {
  error,
  ok,
  validarEtiquetaVertice,
  validarInterruptor,
  validarPesoArista,
  validarVerticeElegido,
  type Resultado,
} from './validation.ts';

/** Una arista del editor, por las etiquetas de sus extremos; `peso` null sin pesos. */
export interface AristaEditor {
  readonly desde: string;
  readonly hacia: string;
  readonly peso: number | null;
}

/**
 * El grafo del editor. Los vértices, en orden alfabético (el del motor); las
 * aristas, en el orden en que se agregaron y en el sentido en que se eligieron
 * (en un no dirigido, «A–B» y «B–A» son la misma: se guarda la primera).
 * `ponderado` lo fija el ejemplo cargado: sin pesos, el campo no se muestra.
 */
export interface EstadoEditor {
  readonly vertices: readonly string[];
  readonly aristas: readonly AristaEditor[];
  readonly dirigido: boolean;
  readonly ponderado: boolean;
}

/** Un cambio aceptado: el estado nuevo y qué pasó, para anunciarlo. */
export interface Cambio {
  readonly estado: EstadoEditor;
  readonly aviso: string;
}

/** El grafo listo para los motores y el origen elegido. */
export interface GrafoElegido {
  readonly grafo: EntradaGrafo;
  readonly origen: string;
}

const compararEtiquetas = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Estado congelado en profundidad: la isla no puede cambiarlo por error. */
function congelar(
  vertices: readonly string[],
  aristas: readonly AristaEditor[],
  dirigido: boolean,
  ponderado: boolean,
): EstadoEditor {
  return Object.freeze({
    vertices: Object.freeze([...vertices].sort(compararEtiquetas)),
    aristas: Object.freeze(
      aristas.map((a) => Object.freeze({ desde: a.desde, hacia: a.hacia, peso: a.peso })),
    ),
    dirigido,
    ponderado,
  });
}

const cambio = (estado: EstadoEditor, aviso: string): Resultado<Cambio> =>
  ok(Object.freeze({ estado, aviso }));

/** «A–B» (no dirigido) o «A→B» (dirigido). */
export const nombreAristaEditor = (a: AristaEditor, dirigido: boolean): string =>
  `${a.desde}${dirigido ? '→' : '–'}${a.hacia}`;

/** La ficha de una arista: «A–B · 7», o «A–B» sin pesos. */
export const fichaArista = (a: AristaEditor, dirigido: boolean): string =>
  a.peso === null
    ? nombreAristaEditor(a, dirigido)
    : `${nombreAristaEditor(a, dirigido)} · ${String(a.peso)}`;

/** «6 de 8 vértices · 9 de 20 aristas». */
export function contador(estado: EstadoEditor): string {
  const v = estado.vertices.length;
  const a = estado.aristas.length;
  return `${String(v)} de ${String(TOPES_GRAFO.maxVertices)} vértices · ${String(a)} de ${String(TOPES_GRAFO.maxAristas)} aristas`;
}

/** ¿Une u y v? En un no dirigido, en cualquier sentido. */
const une = (a: AristaEditor, u: string, v: string, dirigido: boolean): boolean =>
  (a.desde === u && a.hacia === v) || (!dirigido && a.desde === v && a.hacia === u);

/** Lista con «y» al final: «A–C, C–D y C–E». */
function enumerar(partes: readonly string[]): string {
  if (partes.length <= 1) return partes.join('');
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
}

// ---------------------------------------------------------------------------
// Cargar un ejemplo

/**
 * El estado de un ejemplo (dato del repo): pasa por la comprobación del motor y
 * lanza si no la cumple, porque sería un error del código, no del lector.
 */
export function editorDesdeEjemplo(ejemplo: EjemploGrafo): EstadoEditor {
  const g = comprobarGrafo(ejemplo.grafo);
  const etiqueta = (i: number): string => {
    const v = g.vertices[i];
    if (v === undefined) throw new Error(`Vértice ${String(i)} fuera del grafo.`);
    return v;
  };
  const aristas = g.aristas.map((a) => ({
    desde: etiqueta(a.desde),
    hacia: etiqueta(a.hacia),
    peso: g.ponderado ? a.peso : null,
  }));
  return congelar(g.vertices, aristas, g.dirigido, g.ponderado);
}

/** Carga el ejemplo elegido en las pastillas: lista blanca por su nombre. */
export function elegirEjemplo(
  entrada: unknown,
  ejemplos: readonly EjemploGrafo[],
): Resultado<Cambio> {
  const elegido =
    typeof entrada === 'string' ? ejemplos.find((e) => e.nombre === entrada) : undefined;
  if (elegido === undefined) return error('Elige uno de los ejemplos.');
  const estado = editorDesdeEjemplo(elegido);
  return cambio(estado, `Cargaste «${elegido.nombre}»: ${contador(estado)}.`);
}

// ---------------------------------------------------------------------------
// Vértices

/** Agrega el vértice escrito en «Etiqueta (A–Z, 1 a 3 letras)». */
export function agregarVertice(estado: EstadoEditor, entrada: unknown): Resultado<Cambio> {
  const r = validarEtiquetaVertice(entrada);
  if (!r.ok) return error(r.error);
  const v = r.valor;
  if (estado.vertices.includes(v)) {
    return error(
      `El vértice ${v} ya está: cada vértice lleva un nombre distinto, porque las aristas y las tablas lo nombran por él.`,
    );
  }
  if (estado.vertices.length >= TOPES_GRAFO.maxVertices) {
    return error(
      `Ya hay ${String(TOPES_GRAFO.maxVertices)} vértices, el tope del editor: quita uno para agregar otro.`,
    );
  }
  const nuevo = congelar(
    [...estado.vertices, v],
    estado.aristas,
    estado.dirigido,
    estado.ponderado,
  );
  return cambio(nuevo, `Agregaste el vértice ${v}, todavía sin aristas.`);
}

/** Quita el vértice de su ficha y, con él, las aristas que lo tocan. */
export function quitarVertice(estado: EstadoEditor, entrada: unknown): Resultado<Cambio> {
  const r = validarVerticeElegido(entrada, estado.vertices, 'el vértice que quitas');
  if (!r.ok) return error(r.error);
  const v = r.valor;
  if (estado.vertices.length <= TOPES_GRAFO.minVertices) {
    return error(`Un grafo necesita al menos un vértice: agrega otro antes de quitar ${v}.`);
  }
  const tocan = estado.aristas.filter((a) => a.desde === v || a.hacia === v);
  const quedan = estado.aristas.filter((a) => a.desde !== v && a.hacia !== v);
  const nuevo = congelar(
    estado.vertices.filter((x) => x !== v),
    quedan,
    estado.dirigido,
    estado.ponderado,
  );
  const nombres = tocan.map((a) => nombreAristaEditor(a, estado.dirigido));
  const aviso =
    tocan.length === 0
      ? `Quitaste el vértice ${v} (no tenía aristas).`
      : `Quitaste el vértice ${v} y ${tocan.length === 1 ? 'su arista' : `sus ${String(tocan.length)} aristas`} (${enumerar(nombres)}): una arista no puede quedar sin uno de sus extremos.`;
  return cambio(nuevo, aviso);
}

// ---------------------------------------------------------------------------
// Aristas

/** Lee `desde` y `hacia` de la entrada y los valida contra los vértices. */
function leerExtremos(
  estado: EstadoEditor,
  entrada: unknown,
): Resultado<{
  readonly desde: string;
  readonly hacia: string;
  readonly crudo: Record<string, unknown>;
}> {
  if (!esObjetoPlano(entrada)) return error('Elige los dos extremos de la arista.');
  const desde = validarVerticeElegido(
    propia(entrada, 'desde'),
    estado.vertices,
    'el vértice «Desde»',
  );
  if (!desde.ok) return error(desde.error);
  const hacia = validarVerticeElegido(
    propia(entrada, 'hacia'),
    estado.vertices,
    'el vértice «Hacia»',
  );
  if (!hacia.ok) return error(hacia.error);
  return ok({ desde: desde.valor, hacia: hacia.valor, crudo: entrada });
}

/**
 * Agrega la arista de los selectores «Desde» y «Hacia» con el «Peso (1–99)»
 * escrito (solo si el grafo tiene pesos; si no, el peso no se lee).
 * Entrada: `{ desde, hacia, peso }`, leída solo en propiedades propias de datos.
 */
export function agregarArista(estado: EstadoEditor, entrada: unknown): Resultado<Cambio> {
  const r = leerExtremos(estado, entrada);
  if (!r.ok) return error(r.error);
  const { desde, hacia, crudo } = r.valor;
  if (desde === hacia) {
    return error(
      `Sin lazos: una arista de ${desde} a ${desde} no se admite (los grafos de esta unidad son simples: cada arista une dos vértices distintos).`,
    );
  }
  const nueva: AristaEditor = { desde, hacia, peso: null };
  const ya = estado.aristas.find((a) => une(a, desde, hacia, estado.dirigido));
  if (ya !== undefined) {
    const pesa = ya.peso === null ? '' : ` (pesa ${String(ya.peso)})`;
    const quitar = ya.peso === null ? '' : ' Quítala primero si quieres cambiar su peso.';
    const misma =
      ya.desde === desde
        ? `La arista ${nombreAristaEditor(ya, estado.dirigido)} ya está${pesa}.`
        : `La arista ${nombreAristaEditor(nueva, false)} ya está como ${nombreAristaEditor(ya, false)}${pesa}: sin flechas, las dos son la misma.`;
    return error(`${misma}${quitar}`);
  }
  if (estado.aristas.length >= TOPES_GRAFO.maxAristas) {
    return error(
      `Ya hay ${String(TOPES_GRAFO.maxAristas)} aristas, el tope del editor: quita una para agregar otra.`,
    );
  }
  let peso: number | null = null;
  if (estado.ponderado) {
    const p = validarPesoArista(propia(crudo, 'peso'), TOPES_GRAFO.pesoMin, TOPES_GRAFO.pesoMax);
    if (!p.ok) return error(p.error);
    peso = p.valor;
  }
  const agregada: AristaEditor = { desde, hacia, peso };
  const nuevo = congelar(
    estado.vertices,
    [...estado.aristas, agregada],
    estado.dirigido,
    estado.ponderado,
  );
  return cambio(nuevo, `Agregaste la arista ${fichaArista(agregada, estado.dirigido)}.`);
}

/**
 * Quita la arista de su ficha. Entrada: `{ desde, hacia }`. En un no dirigido,
 * A–B y B–A son la misma (como al agregar); en un dirigido, cuenta el sentido.
 */
export function quitarArista(estado: EstadoEditor, entrada: unknown): Resultado<Cambio> {
  const r = leerExtremos(estado, entrada);
  if (!r.ok) return error(r.error);
  const { desde, hacia } = r.valor;
  const i = estado.aristas.findIndex((a) => une(a, desde, hacia, estado.dirigido));
  const quitada = estado.aristas[i];
  if (quitada === undefined) {
    return error(`No hay una arista ${desde}${estado.dirigido ? '→' : '–'}${hacia} que quitar.`);
  }
  const nuevo = congelar(
    estado.vertices,
    estado.aristas.filter((_, k) => k !== i),
    estado.dirigido,
    estado.ponderado,
  );
  return cambio(nuevo, `Quitaste la arista ${fichaArista(quitada, estado.dirigido)}.`);
}

// ---------------------------------------------------------------------------
// Dirigido o no dirigido

/**
 * El interruptor «Dirigido». Con flechas, cada arista va en el sentido en que se
 * agregó. Al quitarlas, A→B y B→A pasarían a ser la misma arista A–B (repetida):
 * el cambio se rechaza nombrando cada par, para que el lector decida cuál quitar
 * (fundirlas en silencio perdería una arista y quizá su peso).
 */
export function cambiarDirigido(estado: EstadoEditor, entrada: unknown): Resultado<Cambio> {
  const r = validarInterruptor(entrada);
  if (!r.ok) return error(r.error);
  const dirigido = r.valor;
  if (dirigido === estado.dirigido) {
    return cambio(estado, dirigido ? 'El grafo ya es dirigido.' : 'El grafo ya es no dirigido.');
  }
  if (!dirigido) {
    const pares: AristaEditor[] = [];
    estado.aristas.forEach((a, i) => {
      const vuelta = estado.aristas.findIndex((b) => b.desde === a.hacia && b.hacia === a.desde);
      if (vuelta > i) pares.push(a);
    });
    const [par] = pares;
    if (par !== undefined && pares.length === 1) {
      return error(
        `No se pueden quitar las flechas: ${par.desde}→${par.hacia} y ${par.hacia}→${par.desde} serían la misma arista ${nombreAristaEditor(par, false)}, repetida. Quita una de las dos primero.`,
      );
    }
    if (pares.length > 1) {
      const lista = pares.map((a) => `${a.desde}→${a.hacia} con ${a.hacia}→${a.desde}`);
      return error(
        `No se pueden quitar las flechas: ${enumerar(lista)} serían, cada par, la misma arista sin flecha, repetida. Quita una de cada par primero.`,
      );
    }
  }
  const nuevo = congelar(estado.vertices, estado.aristas, dirigido, estado.ponderado);
  return cambio(
    nuevo,
    dirigido
      ? 'Ahora es dirigido: cada arista va en el sentido en que la agregaste.'
      : 'Ahora es no dirigido: cada arista se recorre en los dos sentidos.',
  );
}

// ---------------------------------------------------------------------------
// Usar el grafo

/** El grafo del estado en el formato de entrada de los motores. */
export function entradaGrafo(estado: EstadoEditor): EntradaGrafo {
  const aristas: EntradaArista[] = estado.aristas.map((a) =>
    a.peso === null
      ? { desde: a.desde, hacia: a.hacia }
      : { desde: a.desde, hacia: a.hacia, peso: a.peso },
  );
  return {
    vertices: [...estado.vertices],
    aristas,
    dirigido: estado.dirigido,
    ponderado: estado.ponderado,
  };
}

/**
 * «Usar este grafo» con el «Origen» elegido: el grafo pasa además por la
 * comprobación del motor (segunda barrera); si la incumpliera, se dice aquí y
 * no llega a ningún motor.
 */
export function usarGrafo(estado: EstadoEditor, origen: unknown): Resultado<GrafoElegido> {
  const o = validarVerticeElegido(origen, estado.vertices, 'el origen');
  if (!o.ok) return error(o.error);
  const grafo = entradaGrafo(estado);
  try {
    comprobarGrafo(grafo);
  } catch (e) {
    if (e instanceof ErrorGrafo) return error(e.message);
    throw e;
  }
  return ok({ grafo, origen: o.valor });
}
