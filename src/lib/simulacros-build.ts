// Lo que el build prepara para la página de un simulacro: numera las preguntas, les
// da su identificador, corre los motores de las trazas y comprueba que cada código a
// completar sea un tramo real de su archivo. La isla nunca importa esto.

import { prepararTrazaSimulacro } from '../engines/trazas/simulacros.ts';
import { leerArchivo } from './ejercicios-cpp.ts';
import type { Simulacro } from './esquemas-contenido.ts';
import type { Parcial } from './hoja-parcial.ts';
import { unirFormas } from './huecos-vivos.ts';
import { leerHuecos, lineasConColor, sinMarcas, type LineaColor } from './huecos.ts';
import type { EntradaIndice } from './indice.ts';
import { lineasResaltadas, type Fragmento } from './lineas-cpp.ts';
import { formasAceptadas } from './practica-build.ts';
import { idTarjeta } from './repaso.ts';

/** Una unidad publicada: siempre tiene su página. */
type UnidadPublicada = EntradaIndice & { readonly ruta: string };

interface Comun {
  /** Identificador para guardar el resultado: sale de su unidad y su contenido. */
  readonly id: string;
  /** De 1 en adelante, en el orden de la página. */
  readonly numero: number;
  readonly unidad: UnidadPublicada;
}

export type PreguntaTeoria = Comun & Omit<Simulacro['teoria'][number], 'unidad'>;

export type PreguntaTraza = Comun &
  Omit<ReturnType<typeof prepararTrazaSimulacro>, 'unidad' | 'codigo'> & {
    /** El tramo del archivo real, con sus números de línea. */
    readonly archivo: string;
    readonly desde: number;
    readonly hasta: number;
    readonly lineas: readonly (readonly Fragmento[])[];
  };

export type PreguntaCodigo = Comun & {
  readonly titulo: string;
  readonly consigna: string;
  readonly archivo: string;
  readonly lineas: readonly LineaColor[];
  /** Por hueco, en orden: sus formas aceptadas ya normalizadas, en un atributo. */
  readonly aceptadas: readonly string[];
};

export interface SimulacroPreparado {
  readonly teoria: readonly PreguntaTeoria[];
  readonly trazas: readonly PreguntaTraza[];
  readonly codigo: readonly PreguntaCodigo[];
  /** Las unidades del parcial, con cuántas preguntas tiene cada una. */
  readonly unidades: readonly { readonly unidad: UnidadPublicada; readonly total: number }[];
  readonly total: number;
}

/** Ruta interna de la página: «materias/estructura-de-datos/repaso/simulacro-1/». */
export const rutaSimulacro = (materia: string, parcial: number): string =>
  `materias/${materia}/repaso/simulacro-${String(parcial)}/`;

/** Los parciales de una materia que ya tienen su simulacro escrito. */
export const conSimulacro = (
  materia: string,
  parciales: readonly Parcial[],
  simulacros: readonly Pick<Simulacro, 'materia' | 'parcial'>[],
): readonly Parcial[] =>
  parciales.filter((p) => simulacros.some((s) => s.materia === materia && s.parcial === p.numero));

/**
 * Un código a completar: lanza si, sin las marcas, no está tal cual (y una sola vez)
 * en el archivo que se compila.
 */
export function prepararCodigo(
  c: Omit<Simulacro['codigo'][number], 'unidad'>,
  raiz?: string,
): Pick<PreguntaCodigo, 'lineas' | 'aceptadas'> {
  const huecos = leerHuecos(c.texto);
  if (huecos.cantidad[2] > 0) {
    throw new Error(`simulacro, «${c.titulo}»: usa solo ⟦…⟧, en un examen no hay niveles.`);
  }
  const tramo = `\n${sinMarcas(huecos)}\n`;
  const real = `\n${leerArchivo(c.ejercicio, c.archivo, raiz).trimEnd()}\n`;
  const primera = real.indexOf(tramo);
  if (primera === -1 || real.includes(tramo, primera + 1)) {
    throw new Error(
      `simulacro, «${c.titulo}»: sin las marcas tiene que estar una vez, tal cual, en ${c.archivo}.`,
    );
  }
  const respuestas = huecos.lineas.flat().flatMap((s) => (s.tipo === 'hueco' ? [s.respuesta] : []));
  const formas = respuestas.map(formasAceptadas);
  for (const { hueco, respuesta } of c.tambien ?? []) {
    const propias = formas[hueco - 1];
    const nuevas = formasAceptadas(respuesta);
    if (propias === undefined) {
      throw new Error(`simulacro, «${c.titulo}»: no hay un hueco ${String(hueco)}.`);
    }
    if (nuevas.some((f) => propias.includes(f))) {
      throw new Error(`simulacro, «${c.titulo}»: «${respuesta}» ya se acepta.`);
    }
    propias.push(...nuevas);
  }
  return { lineas: lineasConColor(huecos), aceptadas: formas.map(unirFormas) };
}

/** Todo lo que muestra la página. Lanza si algo no cuadra: un simulacro no sale a medias. */
export function prepararSimulacro(simulacro: Simulacro, parcial: Parcial): SimulacroPreparado {
  const unidades = parcial.unidades.filter((u): u is UnidadPublicada => u.ruta !== undefined);
  const unidadDe = (numero: string): UnidadPublicada => {
    const unidad = unidades.find((u) => u.numero === numero);
    if (unidad === undefined) {
      throw new Error(`simulacro: la unidad ${numero} no está publicada en el ${parcial.nombre}.`);
    }
    return unidad;
  };
  let numero = 0;
  const comun = (unidad: string, contenido: string): Comun => {
    numero += 1;
    return { id: idTarjeta(unidad, contenido), numero, unidad: unidadDe(unidad) };
  };
  const teoria = simulacro.teoria.map((p): PreguntaTeoria => ({
    ...p,
    ...comun(p.unidad, p.pregunta),
  }));
  const trazas = simulacro.trazas.map((id): PreguntaTraza => {
    const t = prepararTrazaSimulacro(id);
    if (t.codigo.tipo !== 'archivo') throw new Error(`simulacro: ${id} no muestra un archivo.`);
    const { ejercicio, archivo, desde, hasta } = t.codigo;
    return {
      ...comun(t.unidad, `${t.contexto}\n${t.pregunta.texto}`),
      titulo: t.titulo,
      contexto: t.contexto,
      pregunta: t.pregunta,
      archivo,
      desde,
      hasta,
      lineas: lineasResaltadas(leerArchivo(ejercicio, archivo)).slice(desde - 1, hasta),
    };
  });
  const codigo = simulacro.codigo.map((c): PreguntaCodigo => ({
    ...comun(c.unidad, c.texto),
    titulo: c.titulo,
    consigna: c.consigna,
    archivo: c.archivo,
    ...prepararCodigo(c),
  }));
  const todas: readonly Comun[] = [...teoria, ...trazas, ...codigo];
  if (new Set(todas.map((p) => p.id)).size !== todas.length) {
    throw new Error('simulacro: dos preguntas tienen el mismo identificador.');
  }
  return {
    teoria,
    trazas,
    codigo,
    unidades: unidades.map((unidad) => {
      const total = todas.filter((p) => p.unidad === unidad).length;
      if (total === 0) throw new Error(`simulacro: no pregunta nada de la ${unidad.numero}.`);
      return { unidad, total };
    }),
    total: todas.length,
  };
}
