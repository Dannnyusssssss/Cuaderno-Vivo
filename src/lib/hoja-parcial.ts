// Hojas de repaso por parcial (solo en el build): qué parciales tiene una materia,
// qué unidades entran en cada uno y las líneas que cambian con corchetes.
//
// El parcial de una unidad es el primer número del suyo («1.3» → 1.er parcial). La
// Unidad 0 está fuera del sílabo y no entra en ninguno.

import type { Unidad } from './esquemas-contenido.ts';
import type { UnidadEstadistica } from './estadistica/esquema-unidad.ts';
import {
  hojaDeUnidad,
  type EjercicioHoja,
  type FragmentoHoja,
  type LineaHoja,
} from './hoja-nucleo.ts';
import type { EntradaIndice } from './indice.ts';

export interface Parcial {
  readonly numero: number;
  /** «1.er parcial», «2.º parcial». */
  readonly nombre: string;
  /** Ruta interna de su hoja: «materias/estructura-de-datos/repaso/parcial-1/». */
  readonly ruta: string;
  /** Sus unidades publicadas, en el orden del sílabo. */
  readonly unidades: readonly EntradaIndice[];
}

const ordinal = (n: number): string => `${String(n)}.${n === 1 || n === 3 ? 'er' : 'º'}`;

/** Los parciales con al menos una unidad publicada, en orden. */
export function parcialesDe(materia: string, indice: readonly EntradaIndice[]): Parcial[] {
  const porNumero = new Map<number, EntradaIndice[]>();
  for (const u of indice) {
    if (u.ruta === undefined || u.fueraDelSilabo) continue;
    const numero = Number.parseInt(u.numero, 10);
    porNumero.set(numero, [...(porNumero.get(numero) ?? []), u]);
  }
  return [...porNumero]
    .sort(([a], [b]) => a - b)
    .map(([numero, unidades]) => ({
      numero,
      nombre: `${ordinal(numero)} parcial`,
      ruta: `materias/${materia}/repaso/parcial-${String(numero)}/`,
      unidades,
    }));
}

/** Lo que lleva la primera parte de la hoja, en cualquier materia. */
export interface ResumenDeHoja {
  readonly numero: string;
  readonly slug: string;
  readonly titulo: string;
  readonly ruta: string;
  readonly frase: string;
  readonly recordar: readonly string[];
}

export interface UnidadDeHoja extends ResumenDeHoja {
  readonly ejercicios: readonly EjercicioHoja[];
}

/** Una unidad de Estadística en la hoja: sus fórmulas y sus funciones de R. */
export interface UnidadDeHojaR extends ResumenDeHoja {
  readonly formulas: NonNullable<UnidadEstadistica['formulas']>;
  readonly funciones: NonNullable<UnidadEstadistica['funcionesR']>;
}

/** Cada unidad del parcial con su contenido. Lanza si a alguna le falta. */
function conContenido<U extends Pick<Unidad, 'unidad' | 'frase' | 'recordar'>>(
  parcial: Parcial,
  unidades: readonly U[],
): { resumen: ResumenDeHoja; unidad: U }[] {
  return parcial.unidades.map((entrada) => {
    const unidad = unidades.find((u) => u.unidad === entrada.numero);
    if (unidad === undefined || entrada.ruta === undefined) {
      throw new Error(`Hoja de parcial: la unidad ${entrada.numero} no trae su contenido.`);
    }
    const { numero, slug, titulo, ruta } = entrada;
    return {
      resumen: { numero, slug, titulo, ruta, frase: unidad.frase, recordar: unidad.recordar },
      unidad,
    };
  });
}

/** Lo que muestra la hoja de un parcial de C++. Lanza si una unidad no tiene código núcleo. */
export function unidadesDeHoja(
  parcial: Parcial,
  unidades: readonly Pick<Unidad, 'unidad' | 'frase' | 'recordar' | 'nucleo' | 'propuestos'>[],
): UnidadDeHoja[] {
  return conContenido(parcial, unidades).map(({ resumen, unidad }) => {
    const ejercicios = hojaDeUnidad(unidad);
    if (ejercicios.length === 0) {
      throw new Error(`unidadesDeHoja: la unidad ${resumen.numero} no tiene código núcleo.`);
    }
    return { ...resumen, ejercicios };
  });
}

/** Lo que muestra la hoja de un parcial de Estadística. Lanza si una unidad no trae fórmulas. */
export function unidadesDeHojaR(
  parcial: Parcial,
  unidades: readonly Pick<
    UnidadEstadistica,
    'unidad' | 'frase' | 'recordar' | 'formulas' | 'funcionesR'
  >[],
): UnidadDeHojaR[] {
  return conContenido(parcial, unidades).map(({ resumen, unidad }) => {
    if (unidad.formulas === undefined || unidad.funcionesR === undefined) {
      throw new Error(
        `unidadesDeHojaR: la unidad ${resumen.numero} no tiene fórmulas o funciones de R.`,
      );
    }
    return { ...resumen, formulas: unidad.formulas, funciones: unidad.funcionesR };
  });
}

export interface Equivalencia {
  readonly punteros: string;
  readonly corchetes: string;
}

const textoDe = (linea: LineaHoja): string =>
  linea.fragmentos
    .map((f) => f.texto)
    .join('')
    .trim();

/**
 * Las líneas de un tramo que se escriben distinto con `a[i]`, cada una junto a la
 * que ya se ve con `*(a + i)`; sin repetir las iguales. Vacío si no cambia ninguna.
 */
export function equivalencias(fragmento: FragmentoHoja): Equivalencia[] {
  const punteros = fragmento.vistas.find((v) => v.vista === 'punteros');
  const corchetes = fragmento.vistas.find((v) => v.vista === 'corchetes');
  if (punteros === undefined || corchetes === undefined) return [];
  if (punteros.lineas.length !== corchetes.lineas.length) {
    throw new Error(`equivalencias: ${fragmento.archivo} no tiene las mismas líneas en las dos.`);
  }
  const pares = new Map<string, string>();
  punteros.lineas.forEach((linea, i) => {
    const otra = corchetes.lineas[i];
    if (otra === undefined) return;
    const a = textoDe(linea);
    const b = textoDe(otra);
    if (a !== b) pares.set(a, b);
  });
  return [...pares].map(([a, b]) => ({ punteros: a, corchetes: b }));
}
