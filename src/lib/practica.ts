// Corrección de la práctica (DOMAIN.md §9): huecos de los niveles 1 y 2 y
// código escrito de memoria (nivel 3).
//
// El texto del lector nunca se interpreta ni se convierte: se normaliza con un
// solo recorrido, carácter por carácter (sin regex), y se compara con respuestas
// que el build ya dejó normalizadas en las dos notaciones (`*(a + i)` y `a[i]`).
// Los espacios no importan; los comentarios tampoco. El contenido de las cadenas
// y los caracteres sí, tal cual.

import { TOPES_PRACTICA, validarTextoPractica } from './validation.ts';

/** Espacios que se ignoran: los ASCII y el espacio duro que pegan algunos teclados. */
function esEspacio(codigo: number): boolean {
  return (
    codigo === 32 || // espacio
    codigo === 9 || // tabulador
    codigo === 10 ||
    codigo === 13 ||
    codigo === 11 ||
    codigo === 12 ||
    codigo === 0xa0
  );
}

/**
 * Forma comparable de un fragmento de C++: sin espacios y sin comentarios (`//`
 * hasta el fin de línea, `/* … *\/`) fuera de cadenas y caracteres. Lineal.
 */
export function normalizar(texto: string): string {
  return formas(texto, false).join('');
}

/**
 * La forma comparable de cada línea de un texto, en un solo recorrido. Un
 * comentario `/* … *\/` que ocupa varias líneas deja vacías sus líneas de en medio
 * (no se toman como código).
 */
export function formasPorLinea(texto: string): string[] {
  return formas(texto, true);
}

function formas(texto: string, porLinea: boolean): string[] {
  const lineas: string[] = [];
  let salida = '';
  let literal: '"' | "'" | undefined;
  let comentario: 'linea' | 'bloque' | undefined;
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto[i] ?? '';
    const codigo = texto.charCodeAt(i);
    if (porLinea && codigo === 10) {
      // Fin de línea: termina la línea, un comentario de línea y una cadena sin cerrar.
      lineas.push(salida);
      salida = '';
      literal = undefined;
      if (comentario === 'linea') comentario = undefined;
      continue;
    }
    if (comentario === 'linea') {
      if (codigo === 10) comentario = undefined;
      continue;
    }
    if (comentario === 'bloque') {
      if (c === '*' && texto[i + 1] === '/') {
        comentario = undefined;
        i += 1;
      }
      continue;
    }
    if (literal !== undefined) {
      salida += c;
      if (c === '\\' && i + 1 < texto.length) {
        salida += texto[i + 1] ?? '';
        i += 1;
      } else if (c === literal || codigo === 10) {
        literal = undefined;
      }
      continue;
    }
    if (c === '/' && texto[i + 1] === '/') {
      comentario = 'linea';
      i += 1;
      continue;
    }
    if (c === '/' && texto[i + 1] === '*') {
      comentario = 'bloque';
      i += 1;
      continue;
    }
    if (esEspacio(codigo)) continue;
    if (c === '"' || c === "'") literal = c;
    salida += c;
  }
  lineas.push(salida);
  return lineas;
}

export type EstadoHueco = 'vacio' | 'bien' | 'mal';

/**
 * Un hueco: «vacio» si no escribió nada (o solo espacios), «bien» si coincide con
 * alguna respuesta aceptada (ya normalizada por el build), «mal» si no, o si
 * pasa de los topes.
 */
export function revisarHueco(escrito: unknown, aceptadas: readonly string[]): EstadoHueco {
  const valido = validarTextoPractica(escrito, TOPES_PRACTICA.hueco);
  if (!valido.ok) return typeof escrito === 'string' && escrito.length > 0 ? 'mal' : 'vacio';
  const forma = normalizar(valido.valor);
  if (forma === '') return 'vacio';
  return aceptadas.includes(forma) ? 'bien' : 'mal';
}

/** Una línea del código esperado, con sus formas aceptadas (las dos notaciones). */
export interface LineaEsperada {
  /** Lo que se muestra al corregir (la línea tal cual, sin sangría). */
  readonly texto: string;
  /** Formas normalizadas aceptadas; vacía si la línea no cuenta (llave sola, vacía, comentario). */
  readonly aceptadas: readonly string[];
}

export type EstadoLinea = 'bien' | 'mal' | 'neutra';

export interface ResultadoMemoria {
  readonly lineas: readonly { readonly texto: string; readonly estado: EstadoLinea }[];
  readonly bien: number;
  readonly total: number;
  /** Si el texto no pasó los topes: el mensaje (y nada se corrige). */
  readonly error?: string;
}

/** Líneas que no cuentan: vacías, solo comentario o una llave sola. */
export function lineaNeutra(forma: string): boolean {
  return forma === '' || forma === '{' || forma === '}' || forma === '};';
}

/**
 * Código escrito de memoria contra el esperado, línea por línea: cada línea que
 * cuenta está «bien» si alguna línea del lector tiene una de sus formas
 * aceptadas (el orden no importa, como en la hoja de papel). Cada línea del
 * lector sirve una sola vez: si el archivo repite una línea, hay que escribirla
 * tantas veces como aparece.
 */
export function revisarMemoria(
  escrito: unknown,
  esperadas: readonly LineaEsperada[],
): ResultadoMemoria {
  const valido = validarTextoPractica(escrito, TOPES_PRACTICA.memoria);
  if (!valido.ok) {
    return { lineas: [], bien: 0, total: 0, error: valido.error };
  }
  // Cuántas veces escribió el lector cada forma (multiconjunto).
  const delLector = new Map<string, number>();
  for (const forma of formasPorLinea(valido.valor)) {
    if (forma !== '') delLector.set(forma, (delLector.get(forma) ?? 0) + 1);
  }
  let bien = 0;
  let total = 0;
  const lineas = esperadas.map((l) => {
    if (l.aceptadas.length === 0) return { texto: l.texto, estado: 'neutra' as const };
    total += 1;
    const usada = l.aceptadas.find((a) => (delLector.get(a) ?? 0) > 0);
    if (usada !== undefined) {
      delLector.set(usada, (delLector.get(usada) ?? 0) - 1);
      bien += 1;
    }
    return { texto: l.texto, estado: usada === undefined ? ('mal' as const) : ('bien' as const) };
  });
  return { lineas, bien, total };
}

// ---------------------------------------------------------------------------
// Trazas a mano: el lector escribe un número, NULL, «colgante» o una cadena de
// datos («5 -> 8 -> 3 -> NULL»). Se reduce a fichas con un solo recorrido: números
// (con signo), palabras ASCII en mayúsculas; todo lo demás separa.

const esDigito = (c: number) => c >= 48 && c <= 57;
const esLetra = (c: number) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95;

/** Palabras equivalentes: nullptr y NULL dicen lo mismo en una traza. */
const SINONIMOS: Readonly<Record<string, string>> = { NULLPTR: 'NULL' };

/** «5 -> 8 -> 3 -> NULL» → «5 8 3 NULL»; «nullptr» → «NULL». Lineal. */
export function fichasTraza(texto: string): string {
  const fichas: string[] = [];
  let i = 0;
  while (i < texto.length) {
    const c = texto.charCodeAt(i);
    // «-4» es negativo; en «5-8-3» o «x-4» el guion separa.
    const anterior = texto.charCodeAt(i - 1);
    const negativo =
      c === 45 && esDigito(texto.charCodeAt(i + 1)) && !esLetra(anterior) && !esDigito(anterior);
    if (esDigito(c) || negativo) {
      let fin = i + 1;
      while (fin < texto.length && esDigito(texto.charCodeAt(fin))) fin += 1;
      // «-0» y «007» son el mismo número que «0» y «7».
      fichas.push(String(Number(texto.slice(i, fin)) + 0));
      i = fin;
    } else if (esLetra(c)) {
      let fin = i + 1;
      while (
        fin < texto.length &&
        (esLetra(texto.charCodeAt(fin)) || esDigito(texto.charCodeAt(fin)))
      ) {
        fin += 1;
      }
      const palabra = texto.slice(i, fin).toUpperCase();
      fichas.push(SINONIMOS[palabra] ?? palabra);
      i = fin;
    } else {
      i += 1;
    }
  }
  return fichas.join(' ');
}

/** En una cadena, el NULL del final es opcional: «5 8 3» y «5 8 3 NULL» valen igual. */
export function sinNullFinal(fichas: string): string {
  return fichas === 'NULL' ? fichas : fichas.endsWith(' NULL') ? fichas.slice(0, -5) : fichas;
}

export interface ResultadoTraza {
  readonly estado: EstadoHueco;
  /** Si la respuesta es un error típico conocido: qué significa y cómo se corrige. */
  readonly significa?: string;
}

/**
 * Una respuesta de traza contra la esperada (ya en fichas, del build). Si es
 * un error típico registrado, devuelve su explicación.
 */
export function revisarTraza(
  escrito: unknown,
  esperada: string,
  cadena: boolean,
  errores: Readonly<Record<string, string>> = {},
): ResultadoTraza {
  const valido = validarTextoPractica(escrito, TOPES_PRACTICA.hueco);
  if (!valido.ok) {
    return { estado: typeof escrito === 'string' && escrito.length > 0 ? 'mal' : 'vacio' };
  }
  const leidas = fichasTraza(valido.valor);
  if (leidas === '') return { estado: 'vacio' };
  const forma = cadena ? sinNullFinal(leidas) : leidas;
  if (forma === esperada) return { estado: 'bien' };
  const significa = Object.hasOwn(errores, forma) ? errores[forma] : undefined;
  return significa === undefined ? { estado: 'mal' } : { estado: 'mal', significa };
}
