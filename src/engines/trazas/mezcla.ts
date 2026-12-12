// Trazas a mano de la mezcla (2.2): «después de la línea N de Mezcla.cpp, la vez
// k, ¿qué hay en F1?» o «¿cuánto vale tramos?». La respuesta la calcula el motor
// de mezcla (pasosMezcla, con su borde de validación) y las líneas salen del
// mismo mapa que usa el bloque vivo (lineasDeMezcla): nada se escribe a mano.

import { pasosMezcla, type AlgoritmoMezcla, type Cinta } from '../mezcla.ts';
import type { CodigoVariante } from '../escenarios/index.ts';
import { ARCHIVO_MEZCLA, RUTA_MEZCLA, lineasDeMezcla } from '../../lib/lineas-mezcla.ts';
import { leerArchivo } from '../../lib/ejercicios-cpp.ts';
import { fichasTraza } from '../../lib/practica.ts';
import {
  pasoTrasLinea,
  type GuiaPapelOrdenacion,
  type PreguntaOrdenacionPreparada,
  type TrazaOrdenacionPreparada,
} from './ordenacion.ts';

/** Lo que hay escrito en un archivo (F, F1 o F2), o una variable del motor (`t`, `tramos`). */
export type ConsultaMezcla =
  | { readonly tipo: 'cinta'; readonly cinta: Cinta }
  | { readonly tipo: 'valor'; readonly variable: string };

export interface PreguntaTrazaMezcla {
  /** Después de ejecutar esta línea de Mezcla.cpp… */
  readonly despuesDeLinea: number;
  /** …la vez número `vez` que se ejecuta (por defecto, la primera). */
  readonly vez?: number;
  readonly consulta: ConsultaMezcla;
  readonly pista: string;
  readonly errores?: readonly { readonly respuesta: string; readonly significa: string }[];
}

export interface DefinicionTrazaMezcla {
  readonly titulo: string;
  /** Directa o natural (la clave distingue este tipo de los de ordenación, que usan `algoritmo`). */
  readonly mezcla: AlgoritmoMezcla;
  /** La lista que se escribe en F (pasa por el borde de validación del motor). */
  readonly entrada: readonly number[];
  readonly guia: GuiaPapelOrdenacion;
  readonly preguntas: readonly PreguntaTrazaMezcla[];
}

/**
 * Los métodos que recorre la mezcla, seguidos en el archivo: de la cabecera de
 * `directa` o `natural` al «}» que cierra el último método con una línea del motor.
 */
function tramoDelCodigo(
  lineas: readonly { readonly numero: number }[],
  cabecera: number,
): { desde: number; hasta: number } {
  const texto = leerArchivo(RUTA_MEZCLA, ARCHIVO_MEZCLA).split('\n');
  const ultima = Math.max(...lineas.map((l) => l.numero));
  const cierre = texto.findIndex((l, i) => i >= ultima && l.trimEnd() === '}');
  if (cierre === -1) throw new Error(`${ARCHIVO_MEZCLA}: el último método no se cierra.`);
  return { desde: cabecera, hasta: cierre + 1 };
}

/** Prepara una traza de mezcla en el build: corre el motor y calcula cada respuesta. */
export function prepararDefinicionMezcla(
  def: DefinicionTrazaMezcla,
  id: string,
): TrazaOrdenacionPreparada {
  if (def.titulo.trim() === '') throw new Error(`traza «${id}»: no tiene título.`);
  if (def.preguntas.length === 0) throw new Error(`traza «${id}»: no tiene preguntas.`);
  const lineas = lineasDeMezcla(def.mezcla);
  const numeroDe = new Map(lineas.map((l) => [l.nombre, l.numero]));
  const cabecera = numeroDe.get('head');
  if (cabecera === undefined) throw new Error(`traza «${id}»: la mezcla no tiene cabecera.`);
  const { desde, hasta } = tramoDelCodigo(lineas, cabecera);
  // El motor valida la entrada con sus topes: una entrada inválida detiene el build.
  const pasos = pasosMezcla(def.mezcla, [...def.entrada]).map((p) => {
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
    if (p.despuesDeLinea < desde || p.despuesDeLinea > hasta) {
      throw new Error(
        `${en}: la línea ${String(p.despuesDeLinea)} no está en la mezcla ${def.mezcla}.`,
      );
    }
    const paso = pasoTrasLinea(pasos, p.despuesDeLinea, p.vez);
    if (paso === undefined) {
      throw new Error(`${en}: la línea ${String(p.despuesDeLinea)} no se ejecuta esa vez.`);
    }
    const vez = p.vez !== undefined && p.vez > 1 ? ` (la vez ${String(p.vez)})` : '';
    const momento = `Después de la línea ${String(p.despuesDeLinea)}${vez}`;
    let texto: string;
    let respuesta: string;
    if (p.consulta.tipo === 'cinta') {
      const { cinta } = p.consulta;
      // Lo escrito en el archivo, de principio a fin: las celdas por llenar no cuentan.
      const valores = paso.cintas[cinta].tramos.flat().filter((v): v is number => v !== null);
      if (valores.length === 0) throw new Error(`${en}: ${cinta} está vacío en ese paso.`);
      texto = `${momento}: ¿qué números hay en ${cinta}.txt? Escríbelos en orden, separados por espacios (por ejemplo «1 2 3»).`;
      respuesta = valores.join(' ');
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
    ejercicio: RUTA_MEZCLA,
    archivo: ARCHIVO_MEZCLA,
    desde,
    hasta,
  };
  return { titulo: def.titulo, guia: def.guia, codigo, preguntas };
}
