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

/** Líneas que no cuentan: vacías, solo comentario o una llave sola. */
export function lineaNeutra(forma: string): boolean {
  return forma === '' || forma === '{' || forma === '}' || forma === '};';
}

/**
 * Estado de una fila de la revisión del nivel 3: «bien» (la línea esperada está),
 * «mal» (en su sitio escribió otra cosa), «falta» (no escribió nada en su sitio),
 * «sobra» (una línea que no corresponde a ninguna esperada) y «neutra» (llave
 * sola, vacía o comentario: no cuenta, se muestra como contexto).
 */
export type EstadoFila = 'bien' | 'mal' | 'falta' | 'sobra' | 'neutra';

export interface FilaRevision {
  readonly estado: EstadoFila;
  /**
   * Número de la línea esperada en el archivo real (de 1 en adelante). En «sobra», el
   * de la línea tras la que va (la anterior del rango si va antes de todas; 0 sin rango);
   * no se muestra, sirve para ordenar.
   */
  readonly numero: number;
  /** Índice de la línea esperada (de 0 en adelante); -1 en «sobra». */
  readonly esperada: number;
  /** Lo que escribió el lector en esa línea, sin espacios a los lados (en «bien», «mal» y «sobra»). */
  readonly escrita?: string;
}

export interface ResultadoMemoria {
  readonly filas: readonly FilaRevision[];
  readonly bien: number;
  /** Líneas que cuentan en el rango revisado. */
  readonly total: number;
  readonly conError: number;
  readonly faltan: number;
  readonly deMas: number;
  /** Si el texto no pasó los topes: el mensaje (y nada se corrige). */
  readonly error?: string;
}

/** Un rango de líneas del archivo real (de 1 en adelante, inclusivo). */
export interface RangoLineas {
  readonly desde: number;
  readonly hasta: number;
}

const SIN_RESULTADO = { filas: [], bien: 0, total: 0, conError: 0, faltan: 0, deMas: 0 } as const;

/**
 * Código escrito de memoria contra el esperado (el archivo entero o el rango de
 * una función). Las líneas en blanco, las llaves solas y los comentarios no
 * cuentan en ningún lado. Las demás se emparejan **en el orden del archivo** con
 * la subsecuencia común más larga (como un diff): olvidar o añadir una línea no
 * descuadra el resto. Entre dos líneas emparejadas, lo que sobra de cada lado se
 * reparte en orden: una esperada con una escrita es «mal» (con lo escrito), una
 * esperada sola «falta» y una escrita sola «sobra». Cada línea escrita sirve una
 * sola vez. Tabla de como mucho (líneas del rango) × 300 (el tope de líneas).
 */
export function revisarMemoria(
  escrito: unknown,
  esperadas: readonly LineaEsperada[],
  rango?: RangoLineas,
): ResultadoMemoria {
  const valido = validarTextoPractica(escrito, TOPES_PRACTICA.memoria);
  if (!valido.ok) return { ...SIN_RESULTADO, error: valido.error };
  const desde = Math.max(1, rango?.desde ?? 1) - 1;
  const hasta = Math.min(esperadas.length, rango?.hasta ?? esperadas.length);

  // Lo que cuenta de cada lado: índices de las esperadas y líneas del lector.
  const cuentan: number[] = [];
  for (let i = desde; i < hasta; i += 1) {
    if ((esperadas[i]?.aceptadas.length ?? 0) > 0) cuentan.push(i);
  }
  const crudas = valido.valor.split('\n');
  const formas = formasPorLinea(valido.valor);
  const lector: { forma: string; texto: string }[] = [];
  formas.forEach((forma, j) => {
    if (!lineaNeutra(forma)) lector.push({ forma, texto: (crudas[j] ?? '').trim() });
  });

  // Sin líneas que cuenten (rango vacío o solo llaves y comentarios) no hay nada que
  // revisar: un «0 de 0» se leería como acierto.
  if (cuentan.length === 0) {
    return { ...SIN_RESULTADO, error: 'Esa parte no tiene líneas de código que revisar.' };
  }
  const n = cuentan.length;
  const m = lector.length;
  const coincide = (a: number, b: number): boolean =>
    esperadas[cuentan[a] ?? -1]?.aceptadas.includes(lector[b]?.forma ?? '') ?? false;
  // L[a][b]: largo de la subsecuencia común de cuentan[a..] y lector[b..].
  const ancho = m + 1;
  const L = new Uint16Array((n + 1) * ancho);
  for (let a = n - 1; a >= 0; a -= 1) {
    for (let b = m - 1; b >= 0; b -= 1) {
      L[a * ancho + b] = coincide(a, b)
        ? (L[(a + 1) * ancho + b + 1] ?? 0) + 1
        : Math.max(L[(a + 1) * ancho + b] ?? 0, L[a * ancho + b + 1] ?? 0);
    }
  }

  // Recorrido: cada esperada que cuenta recibe su fila; las «sobra» se cuelgan detrás.
  const filaDe = new Map<number, FilaRevision>();
  const detras = new Map<number, FilaRevision[]>();
  let anterior = desde - 1;
  let pendientesE: number[] = [];
  let pendientesL: number[] = [];
  const volcar = (): void => {
    pendientesE.forEach((a, k) => {
      const i = cuentan[a] ?? 0;
      const b = pendientesL[k];
      filaDe.set(
        i,
        b === undefined
          ? { estado: 'falta', numero: i + 1, esperada: i }
          : { estado: 'mal', numero: i + 1, esperada: i, escrita: lector[b]?.texto ?? '' },
      );
    });
    const ultima = pendientesE.length > 0 ? (cuentan[pendientesE.at(-1) ?? 0] ?? 0) : anterior;
    const sobran = pendientesL.slice(pendientesE.length).map((b): FilaRevision => ({
      estado: 'sobra',
      numero: ultima + 1,
      esperada: -1,
      escrita: lector[b]?.texto ?? '',
    }));
    if (sobran.length > 0) detras.set(ultima, [...(detras.get(ultima) ?? []), ...sobran]);
    pendientesE = [];
    pendientesL = [];
  };
  let a = 0;
  let b = 0;
  let bien = 0;
  while (a < n || b < m) {
    if (
      a < n &&
      b < m &&
      coincide(a, b) &&
      L[a * ancho + b] === (L[(a + 1) * ancho + b + 1] ?? 0) + 1
    ) {
      volcar();
      const i = cuentan[a] ?? 0;
      filaDe.set(i, {
        estado: 'bien',
        numero: i + 1,
        esperada: i,
        escrita: lector[b]?.texto ?? '',
      });
      anterior = i;
      bien += 1;
      a += 1;
      b += 1;
    } else if (b >= m || (a < n && (L[(a + 1) * ancho + b] ?? 0) >= (L[a * ancho + b + 1] ?? 0))) {
      pendientesE.push(a);
      a += 1;
    } else {
      pendientesL.push(b);
      b += 1;
    }
  }
  volcar();

  // Filas en el orden del archivo, con las neutras como contexto.
  const filas: FilaRevision[] = [...(detras.get(desde - 1) ?? [])];
  for (let i = desde; i < hasta; i += 1) {
    filas.push(filaDe.get(i) ?? { estado: 'neutra', numero: i + 1, esperada: i });
    filas.push(...(detras.get(i) ?? []));
  }
  const contar = (estado: EstadoFila): number => filas.filter((f) => f.estado === estado).length;
  return {
    filas,
    bien,
    total: n,
    conError: contar('mal'),
    faltan: contar('falta'),
    deMas: contar('sobra'),
  };
}

/** Lo que se dibuja de la revisión: una fila, o un pliegue que esconde varias seguidas. */
export type ElementoRevision =
  | { readonly tipo: 'fila'; readonly indice: number }
  | { readonly tipo: 'pliegue'; readonly desde: number; readonly hasta: number };

/**
 * Pliega los tramos largos sin errores: cada fila con error («mal», «falta»,
 * «sobra») queda a la vista con `contexto` filas arriba y abajo; un tramo
 * escondido de al menos `minimo` filas se vuelve un pliegue (índices inclusivos);
 * uno más corto se muestra entero (un pliegue de una o dos filas no ahorra nada).
 */
export function plegarFilas(
  filas: readonly FilaRevision[],
  contexto = 1,
  minimo = 3,
): ElementoRevision[] {
  const visible = filas.map(() => false);
  filas.forEach((f, i) => {
    if (f.estado === 'bien' || f.estado === 'neutra') return;
    for (let k = Math.max(0, i - contexto); k <= Math.min(filas.length - 1, i + contexto); k += 1) {
      visible[k] = true;
    }
  });
  const elementos: ElementoRevision[] = [];
  let i = 0;
  while (i < filas.length) {
    if (visible[i] === true) {
      elementos.push({ tipo: 'fila', indice: i });
      i += 1;
      continue;
    }
    let fin = i;
    while (fin + 1 < filas.length && visible[fin + 1] !== true) fin += 1;
    if (fin - i + 1 >= minimo) elementos.push({ tipo: 'pliegue', desde: i, hasta: fin });
    else for (let k = i; k <= fin; k += 1) elementos.push({ tipo: 'fila', indice: k });
    i = fin + 1;
  }
  return elementos;
}

// ---------------------------------------------------------------------------
// Trazas a mano: el lector escribe un número, NULL, «colgante» o una cadena de
// datos («5 -> 8 -> 3 -> NULL»). Se reduce a fichas con un solo recorrido: números
// (con signo), palabras ASCII en mayúsculas; todo lo demás separa.

const esDigito = (c: number) => c >= 48 && c <= 57;
const esLetra = (c: number) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95;

/** Palabras equivalentes en una traza: nullptr es NULL e infinito es INF. */
const SINONIMOS: Readonly<Record<string, string>> = { NULLPTR: 'NULL', INFINITO: 'INF' };

/** «5 -> 8 -> 3 -> NULL» → «5 8 3 NULL»; «nullptr» → «NULL»; «infinito» → «INF». Lineal. */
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

/** La ficha de una pila vacía en una traza de expresión («vacía» o «vacia»). */
export const PILA_VACIA = 'VACÍA';

const esOperadorOParentesis = (c: number) =>
  c === 43 ||
  c === 45 ||
  c === 42 ||
  c === 47 ||
  c === 94 ||
  c === 40 ||
  c === 41 ||
  c === 91 ||
  c === 93 ||
  c === 123 ||
  c === 125;

/** Espacios (también el duro y los finos que deja pegar), saltos de línea, coma y «→»: separan. */
const esSeparadorExpresion = (c: number) =>
  c === 32 ||
  c === 9 ||
  c === 10 ||
  c === 13 ||
  c === 44 ||
  c === 0xa0 ||
  c === 0x2009 ||
  c === 0x202f ||
  c === 0x3000 ||
  c === 0x2192;

/** Más cifras que esto no caben en un valor del motor (±999 999): se dejan tal cual. */
const CIFRAS_MAXIMAS = 7;

/**
 * Respuesta de una traza de expresión en fichas: «a b c d - * +», «+ * (» o un
 * número. Los espacios (al inicio, al final o dobles), las comas y las flechas
 * («→» o «->») solo separan; una letra es una ficha (sin distinguir mayúsculas);
 * un «-» pegado a una cifra es el signo de un número negativo si no va justo
 * después de un operando («-4», «30 -4»), y en «6-4» separa. «vacía» o «vacia»,
 * sola, es la pila vacía. Cualquier otro carácter: null (no se puede leer).
 * Lineal, sin regex.
 */
export function fichasExpresion(texto: string): string | null {
  const limpio = texto.trim().toLowerCase();
  if (limpio === 'vacía' || limpio === 'vacia') return PILA_VACIA;
  const fichas: string[] = [];
  let i = 0;
  while (i < texto.length) {
    const c = texto.charCodeAt(i);
    const anterior = texto.charCodeAt(i - 1);
    const negativo =
      c === 45 && esDigito(texto.charCodeAt(i + 1)) && !esLetra(anterior) && !esDigito(anterior);
    if (esDigito(c) || negativo) {
      let fin = i + 1;
      while (fin < texto.length && esDigito(texto.charCodeAt(fin))) fin += 1;
      const cifras = texto.slice(i, fin);
      // «-0» y «007» son 0 y 7; una tira enorme queda tal cual (nunca coincide).
      fichas.push(cifras.length > CIFRAS_MAXIMAS ? cifras : String(Number(cifras) + 0));
      i = fin;
    } else if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122)) {
      fichas.push(texto.charAt(i).toUpperCase());
      i += 1;
    } else if (c === 45 && texto.charCodeAt(i + 1) === 62) {
      i += 2; // «->» es una flecha: separa
    } else if (esOperadorOParentesis(c)) {
      fichas.push(texto.charAt(i));
      i += 1;
    } else if (esSeparadorExpresion(c)) {
      i += 1;
    } else {
      return null;
    }
  }
  return fichas.join(' ');
}

/** Lo que se dice cuando una respuesta de expresión tiene un carácter que no se lee. */
export const FORMATO_EXPRESION =
  'Hay un carácter que no se lee. Usa solo letras, números, operadores (+ - * / ^) y paréntesis, separados por espacios.';

export interface ResultadoTraza {
  readonly estado: EstadoHueco;
  /** Si la respuesta es un error típico conocido: qué significa y cómo se corrige. */
  readonly significa?: string;
  /** La respuesta tiene un carácter que no se lee (no se compara: se dice FORMATO_EXPRESION). */
  readonly ilegible?: true;
}

/**
 * Una respuesta de traza contra la esperada (ya en fichas, del build). Si es
 * un error típico registrado, devuelve su explicación. Con `expresion`, la
 * respuesta se lee con fichasExpresion (operadores y paréntesis cuentan).
 */
export function revisarTraza(
  escrito: unknown,
  esperada: string,
  cadena: boolean,
  errores: Readonly<Record<string, string>> = {},
  expresion = false,
): ResultadoTraza {
  const valido = validarTextoPractica(escrito, TOPES_PRACTICA.hueco);
  if (!valido.ok) {
    return { estado: typeof escrito === 'string' && escrito.length > 0 ? 'mal' : 'vacio' };
  }
  if (expresion) {
    const leidas = fichasExpresion(valido.valor);
    if (leidas === '') return { estado: 'vacio' };
    if (leidas === null) return { estado: 'mal', ilegible: true };
    if (leidas === esperada) return { estado: 'bien' };
    const significa = Object.hasOwn(errores, leidas) ? errores[leidas] : undefined;
    return significa === undefined ? { estado: 'mal' } : { estado: 'mal', significa };
  }
  const leidas = fichasTraza(valido.valor);
  if (leidas === '') return { estado: 'vacio' };
  const forma = cadena ? sinNullFinal(leidas) : leidas;
  if (forma === esperada) return { estado: 'bien' };
  const significa = Object.hasOwn(errores, forma) ? errores[forma] : undefined;
  return significa === undefined ? { estado: 'mal' } : { estado: 'mal', significa };
}
