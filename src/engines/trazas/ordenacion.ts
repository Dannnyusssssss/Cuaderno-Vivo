// Trazas a mano de la ordenación (2.1): «¿cómo queda el arreglo después de la
// línea N, la vez k?». La respuesta la calculan los motores de ordenación
// (pasosBarras y pasosCubetas, con su borde de validación) y las líneas salen del
// mismo mapa que usa el bloque vivo (lineasDeOrdenamiento): nada se escribe a mano.

import { pasosCubetas, ALGORITMOS_CUBETAS, type AlgoritmoCubetas } from '../cubetas.ts';
import { pasosBarras, type AlgoritmoBarras } from '../ordenacion.ts';
import type { CodigoVariante } from '../escenarios/index.ts';
import {
  ARCHIVO_ORDENAMIENTO,
  RUTA_ORDENAMIENTO,
  lineasDeOrdenamiento,
  type AlgoritmoOrdenacion,
} from '../../lib/lineas-ordenamiento.ts';
import { fichasTraza } from '../../lib/practica.ts';

/** El arreglo entero, o una variable del método (`p`, `exp`, `pos`…). */
export type ConsultaOrdenacion =
  { readonly tipo: 'arreglo' } | { readonly tipo: 'valor'; readonly variable: string };

export interface PreguntaTrazaOrdenacion {
  /** Después de ejecutar esta línea de Ordenamiento.cpp… */
  readonly despuesDeLinea: number;
  /** …la vez número `vez` que se ejecuta (por defecto, la primera). */
  readonly vez?: number;
  readonly consulta: ConsultaOrdenacion;
  readonly pista: string;
  readonly errores?: readonly { readonly respuesta: string; readonly significa: string }[];
}

export interface GuiaPapelOrdenacion {
  readonly anotar: readonly string[];
  readonly marcar: readonly string[];
  readonly comprobaciones: readonly [string, string];
}

export interface DefinicionTrazaOrdenacion {
  readonly titulo: string;
  readonly algoritmo: AlgoritmoOrdenacion;
  /** La lista que se ordena (pasa por el borde de validación del motor). */
  readonly entrada: readonly number[];
  readonly guia: GuiaPapelOrdenacion;
  readonly preguntas: readonly PreguntaTrazaOrdenacion[];
}

export interface PreguntaOrdenacionPreparada {
  readonly texto: string;
  readonly esperada: string;
  readonly respuesta: string;
  readonly cadena: false;
  readonly expresion: false;
  readonly pista: string;
  readonly errores: Readonly<Record<string, string>>;
  readonly linea: number;
}

export interface TrazaOrdenacionPreparada {
  readonly titulo: string;
  readonly guia: GuiaPapelOrdenacion;
  readonly codigo: CodigoVariante;
  readonly preguntas: readonly PreguntaOrdenacionPreparada[];
}

interface PasoComun {
  readonly linea: string;
  readonly arreglo: readonly number[];
  readonly variables: Readonly<Record<string, number | string>>;
}

function pasosDe(algoritmo: AlgoritmoOrdenacion, entrada: readonly number[]): readonly PasoComun[] {
  return (ALGORITMOS_CUBETAS as readonly string[]).includes(algoritmo)
    ? pasosCubetas(algoritmo as AlgoritmoCubetas, [...entrada])
    : pasosBarras(algoritmo as AlgoritmoBarras, [...entrada]);
}

/**
 * El paso justo después de la `vez`-ésima ejecución de la línea (la última de esa
 * racha), como en las trazas de memoria: dos pasos seguidos en la misma línea
 * cuentan como una sola vez.
 */
export function pasoTrasLinea<T extends { readonly numero: number }>(
  pasos: readonly T[],
  linea: number,
  vez = 1,
): T | undefined {
  let rachas = 0;
  for (let i = 0; i < pasos.length; i += 1) {
    if (pasos[i]?.numero !== linea) continue;
    if (pasos[i - 1]?.numero !== linea) rachas += 1;
    if (rachas === vez && pasos[i + 1]?.numero !== linea) return pasos[i];
  }
  return undefined;
}

/** Prepara una traza de ordenación en el build: corre el motor y calcula cada respuesta. */
export function prepararDefinicionOrdenacion(
  def: DefinicionTrazaOrdenacion,
  id: string,
): TrazaOrdenacionPreparada {
  if (def.titulo.trim() === '') throw new Error(`traza «${id}»: no tiene título.`);
  if (def.preguntas.length === 0) throw new Error(`traza «${id}»: no tiene preguntas.`);
  const lineas = lineasDeOrdenamiento(def.algoritmo);
  const numeroDe = new Map(lineas.map((l) => [l.nombre, l.numero]));
  const cabecera = numeroDe.get('head');
  const cierre = numeroDe.get('end');
  if (cabecera === undefined || cierre === undefined) {
    throw new Error(`traza «${id}»: el método no tiene cabecera o cierre.`);
  }
  // El motor valida la entrada con sus topes: una entrada inválida detiene el build.
  const pasos = pasosDe(def.algoritmo, def.entrada).map((p) => {
    const numero = numeroDe.get(p.linea);
    if (numero === undefined)
      throw new Error(`traza «${id}»: la línea «${p.linea}» no tiene número.`);
    return { ...p, numero };
  });
  const preguntas = def.preguntas.map((p, k): PreguntaOrdenacionPreparada => {
    const en = `traza «${id}», pregunta ${String(k + 1)}`;
    if (p.pista.trim() === '') throw new Error(`${en}: no tiene pista.`);
    if (p.vez !== undefined && !(Number.isSafeInteger(p.vez) && p.vez >= 1)) {
      throw new Error(`${en}: «vez» debe ser un entero desde 1.`);
    }
    if (p.despuesDeLinea < cabecera || p.despuesDeLinea > cierre) {
      throw new Error(`${en}: la línea ${String(p.despuesDeLinea)} no está en ${def.algoritmo}.`);
    }
    const paso = pasoTrasLinea(pasos, p.despuesDeLinea, p.vez);
    if (paso === undefined) {
      throw new Error(`${en}: la línea ${String(p.despuesDeLinea)} no se ejecuta esa vez.`);
    }
    const vez = p.vez !== undefined && p.vez > 1 ? ` (la vez ${String(p.vez)})` : '';
    const momento = `Después de la línea ${String(p.despuesDeLinea)}${vez}`;
    let texto: string;
    let respuesta: string;
    if (p.consulta.tipo === 'arreglo') {
      texto = `${momento}: ¿cómo queda el arreglo? Escribe sus valores en orden, separados por espacios (por ejemplo «1 2 3»).`;
      respuesta = paso.arreglo.join(' ');
    } else {
      const { variable } = p.consulta;
      if (!Object.hasOwn(paso.variables, variable)) {
        throw new Error(`${en}: «${variable}» no existe en ese paso.`);
      }
      const valor = paso.variables[variable];
      if (typeof valor !== 'number') throw new Error(`${en}: «${variable}» no es un número.`);
      texto = `${momento}: ¿cuánto vale ${variable}?`;
      respuesta = String(valor);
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
  const codigo: CodigoVariante = {
    tipo: 'archivo',
    ejercicio: RUTA_ORDENAMIENTO,
    archivo: ARCHIVO_ORDENAMIENTO,
    desde: cabecera,
    hasta: cierre,
  };
  return { titulo: def.titulo, guia: def.guia, codigo, preguntas };
}
