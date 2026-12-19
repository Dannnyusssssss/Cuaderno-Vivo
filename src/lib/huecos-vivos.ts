// Lo que la isla de práctica calcula para armar los huecos vivos (Huecos.astro)
// a partir del HTML estático: los campos de cada nivel y las líneas esperadas del
// nivel 3. Son funciones puras, sin DOM, y las usa también el build (para las
// respuestas aceptadas), así que las dos partes no pueden dar cosas distintas.
// Solo leen texto del repositorio, nunca lo que escribe el lector.

import { sangriaDe } from './lineas-cpp.ts';
import { formasPorLinea, lineaNeutra, type LineaEsperada } from './practica.ts';

/** Un hueco tal como está en el HTML estático, en el orden del archivo. */
export interface HuecoLeido {
  readonly nivel: 1 | 2;
  /** Línea del archivo (de 1 en adelante). */
  readonly linea: number;
  readonly respuesta: string;
  /** Formas aceptadas ya normalizadas, como las deja `unirFormas`. */
  readonly aceptadas: string;
}

/**
 * Las formas aceptadas en un solo atributo, una por línea. No vale separarlas con
 * un espacio: las cadenas conservan los suyos (`cout << " "`), y un hueco nunca
 * cruza de línea.
 */
export function unirFormas(formas: readonly string[]): string {
  return formas.join('\n');
}

/** Lo contrario de `unirFormas`. */
export function separarFormas(atributo: string): string[] {
  return atributo.split('\n').filter((f) => f !== '');
}

/** El campo de un hueco en un nivel. */
export interface CampoHueco {
  readonly id: string;
  /** Lo que dice el lector de pantalla: «Hueco 1 de 4, línea 5». */
  readonly etiqueta: string;
  readonly aceptadas: string;
  readonly respuesta: string;
  /** Ancho del campo, en caracteres. */
  readonly tamano: number;
}

/**
 * El campo de cada hueco en un nivel (los de su nivel y los anteriores, numerados
 * en orden); undefined si en ese nivel se muestra como código. Uno por hueco leído.
 */
export function camposDeNivel(
  huecos: readonly HuecoLeido[],
  nivel: 1 | 2,
  prefijo: string,
): (CampoHueco | undefined)[] {
  const total = huecos.filter((h) => h.nivel <= nivel).length;
  let n = 0;
  return huecos.map((h) => {
    if (h.nivel > nivel) return undefined;
    n += 1;
    return {
      id: `${prefijo}-n${String(nivel)}-h${String(n)}`,
      etiqueta: `Hueco ${String(n)} de ${String(total)}, línea ${String(h.linea)}`,
      aceptadas: h.aceptadas,
      respuesta: h.respuesta,
      tamano: Math.min(40, Math.max(3, h.respuesta.length + 1)),
    };
  });
}

/**
 * Agrega a cada forma su variante con `nullptr` (con `NULL` también vale, C++11),
 * sin repetir ni dejar vacías. Solo cambia la palabra entera.
 */
export function conVariantes(formas: readonly string[]): string[] {
  return [...new Set(formas.flatMap((f) => [f, f.replace(/\bNULL\b/g, 'nullptr')]))].filter(
    (f) => f !== '',
  );
}

/** Una línea esperada con su sangría, para dibujar la revisión con su estructura. */
export interface EsperadaConSangria extends LineaEsperada {
  readonly sangria: number;
}

/**
 * Líneas esperadas del nivel 3 a partir de las dos vistas del archivo. La de
 * corchetes tiene las mismas líneas que la de punteros (lo garantiza el
 * conversor; si no, lanza), así que cada línea acepta su forma en las dos
 * notaciones (y con nullptr). Las líneas dentro de un comentario no cuentan.
 */
export function esperadasDeVistas(punteros: string, corchetes: string): EsperadaConSangria[] {
  const texto = punteros.replace(/\n$/, '');
  const formasPunteros = formasPorLinea(texto);
  const formasCorchetes = formasPorLinea(corchetes.replace(/\n$/, ''));
  const lineas = texto.split('\n');
  if (formasPunteros.length !== lineas.length || formasCorchetes.length !== lineas.length) {
    throw new Error('La vista con corchetes no tiene las mismas líneas que el archivo.');
  }
  return lineas.map((linea, i) => {
    const forma = formasPunteros[i] ?? '';
    return {
      texto: linea.trim(),
      aceptadas: lineaNeutra(forma) ? [] : conVariantes([forma, formasCorchetes[i] ?? '']),
      sangria: sangriaDe([{ texto: linea, clase: undefined }]),
    };
  });
}
