// Lo que el build prepara para corregir la práctica (src/lib/practica.ts): las
// respuestas aceptadas ya normalizadas en las dos notaciones. Solo procesa código
// del repositorio; la isla nunca importa esto (ni el conversor).

import { aCorchetes, convertirExpresiones, ErrorNotacion } from './notacion-cpp.ts';
import { formasPorLinea, lineaNeutra, normalizar, type LineaEsperada } from './practica.ts';

/**
 * Con `NULL` también vale `nullptr` (C++11): la misma forma con la palabra
 * cambiada. Solo cambia la palabra entera, nunca dentro de otro nombre.
 */
function conNullptr(forma: string): string {
  return forma.replace(/(?<![A-Za-z0-9_])NULL(?![A-Za-z0-9_])/g, 'nullptr');
}

/** Agrega a cada forma su variante con nullptr, sin repetir ni dejar vacías. */
function completar(formas: readonly string[]): string[] {
  return [...new Set(formas.flatMap((f) => [f, conNullptr(f)]))].filter((f) => f !== '');
}

/** Formas aceptadas de un fragmento: tal cual (punteros), con corchetes y con nullptr. */
export function formasAceptadas(fragmento: string): string[] {
  const formas = [normalizar(fragmento)];
  try {
    formas.push(normalizar(convertirExpresiones(fragmento)));
  } catch (e) {
    // Un hueco puede ser un pedazo de expresión («*(a»): entonces solo vale tal cual.
    if (!(e instanceof ErrorNotacion)) throw e;
  }
  return completar(formas);
}

/**
 * Líneas esperadas de un archivo para el nivel 3. La vista con corchetes tiene
 * las mismas líneas que la original (lo garantiza el conversor), así que cada
 * línea acepta su forma en las dos notaciones (y con nullptr). Las líneas dentro
 * de un comentario de varias líneas no cuentan.
 */
export function lineasEsperadas(archivo: string): LineaEsperada[] {
  const texto = archivo.replace(/\n$/, '');
  const lineas = texto.split('\n');
  const punteros = formasPorLinea(texto);
  const corchetes = formasPorLinea(aCorchetes(archivo).replace(/\n$/, ''));
  if (punteros.length !== corchetes.length || punteros.length !== lineas.length) {
    throw new Error('La vista con corchetes no tiene las mismas líneas que el archivo.');
  }
  return lineas.map((linea, i) => {
    const forma = punteros[i] ?? '';
    const aceptadas = lineaNeutra(forma) ? [] : completar([forma, corchetes[i] ?? '']);
    return { texto: linea.trim(), aceptadas };
  });
}
