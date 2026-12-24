// Borde único de validación: toda entrada externa (campos de los simuladores,
// lo leído de localStorage, parámetros de URL si algún día los hay) pasa por
// aquí antes de llegar a la lógica. Lista blanca, topes y mensajes en lenguaje
// humano. Nunca eval ni regex con retroceso catastrófico.

export type Resultado<T> =
  { readonly ok: true; readonly valor: T } | { readonly ok: false; readonly error: string };

/** Un validador recibe cualquier cosa y devuelve un valor tipado o un error. */
export type Validador<T> = (entrada: unknown) => Resultado<T>;

export const ok = <T>(valor: T): Resultado<T> => ({ ok: true, valor });
export const error = <T = never>(mensaje: string): Resultado<T> => ({ ok: false, error: mensaje });

// ---------------------------------------------------------------------------
// Lista de enteros (simuladores de ordenamiento, pilas, colas, listas…)

export interface OpcionesListaEnteros {
  /** Valor mínimo permitido (entero). */
  readonly min: number;
  /** Valor máximo permitido (entero). */
  readonly max: number;
  /** Cantidad máxima de valores. */
  readonly maxCantidad: number;
  /** Cantidad mínima de valores (por defecto, 1). */
  readonly minCantidad?: number;
}

/** Tope de caracteres del texto antes de analizarlo, sea cual sea el simulador. */
export const MAX_CARACTERES_LISTA = 200;

// Solo espacios ASCII: \s también aceptaría espacios Unicode (U+2028, U+00A0…).
const CARACTERES_PERMITIDOS = /^[0-9, \t\r\n-]*$/;
const SEPARADORES = /[ \t\r\n,]+/;
const ENTERO = /^-?[0-9]{1,6}$/;
/** El mayor valor absoluto que se puede escribir (las 6 cifras de ENTERO). */
export const MAX_ABSOLUTO_LISTA = 999_999;

/** Recorta un fragmento de la entrada para mostrarlo en un mensaje. */
function recortar(texto: string, maximo = 10): string {
  return texto.length > maximo ? `${texto.slice(0, maximo)}…` : texto;
}

function opcionesValidas(o: OpcionesListaEnteros): boolean {
  const minCantidad = o.minCantidad ?? 1;
  return (
    Number.isSafeInteger(o.min) &&
    Number.isSafeInteger(o.max) &&
    o.min <= o.max &&
    Number.isSafeInteger(o.maxCantidad) &&
    Number.isSafeInteger(minCantidad) &&
    minCantidad >= 0 &&
    minCantidad <= o.maxCantidad
  );
}

/**
 * Valida un texto como «5, 3, 8» o «5 3 8» y devuelve la lista de enteros.
 * Rechaza lo que no sea dígitos, comas, espacios o el signo menos (cuando el
 * rango admite negativos), los valores fuera de rango y las listas largas.
 */
export function validarListaEnteros(
  entrada: unknown,
  opciones: OpcionesListaEnteros,
): Resultado<number[]> {
  if (!opcionesValidas(opciones)) {
    throw new Error('Opciones de validación inválidas');
  }
  const { min, max, maxCantidad } = opciones;
  const minCantidad = opciones.minCantidad ?? 1;

  if (typeof entrada !== 'string') {
    return error('Escribe los números separados por comas o espacios.');
  }
  if (entrada.length > MAX_CARACTERES_LISTA) {
    return error(
      maxCantidad === 1
        ? 'El texto es demasiado largo: escribe un solo número.'
        : `El texto es demasiado largo: escribe como máximo ${String(maxCantidad)} números.`,
    );
  }
  if (!CARACTERES_PERMITIDOS.test(entrada)) {
    return error('Solo se aceptan números enteros separados por comas o espacios.');
  }
  if (min >= 0 && entrada.includes('-')) {
    return error(`Usa números de ${String(min)} a ${String(max)}, sin signo menos.`);
  }

  const textoLimpio = entrada.trim();
  const partes = textoLimpio === '' ? [] : textoLimpio.split(SEPARADORES).filter((p) => p !== '');

  if (partes.length < minCantidad) {
    return error(
      minCantidad === 1
        ? 'Escribe al menos un número.'
        : `Escribe al menos ${String(minCantidad)} números.`,
    );
  }
  if (partes.length > maxCantidad) {
    return error(`Son demasiados números: el máximo es ${String(maxCantidad)}.`);
  }

  const valores: number[] = [];
  for (const parte of partes) {
    if (!ENTERO.test(parte)) {
      return error(`«${recortar(parte)}» no es un número entero válido.`);
    }
    // + 0 convierte -0 en 0.
    const valor = Number(parte) + 0;
    if (valor < min || valor > max) {
      return error(
        `${String(valor)} está fuera del rango: usa números de ${String(min)} a ${String(max)}.`,
      );
    }
    valores.push(valor);
  }
  return ok(valores);
}

// ---------------------------------------------------------------------------
// Un solo entero escrito (n del árbol de llamadas, discos de Hanói)

/** Tope de caracteres de un entero escrito (con espacios alrededor). */
export const MAX_CARACTERES_ENTERO = 12;
const ENTERO_SOLO = /^[0-9]{1,3}$/;

/**
 * Valida un texto como «5» (con espacios alrededor si los hay) y devuelve el
 * entero, dentro de [min, max] (enteros no negativos y pequeños: los topes de los
 * simuladores de recursión). Rechaza signos, decimales, letras y textos largos.
 */
export function validarEnteroEnRango(
  entrada: unknown,
  min: number,
  max: number,
): Resultado<number> {
  if (
    !Number.isSafeInteger(min) ||
    !Number.isSafeInteger(max) ||
    min < 0 ||
    min > max ||
    max > 999
  ) {
    throw new Error('Opciones de validación inválidas');
  }
  const rango = `de ${String(min)} a ${String(max)}`;
  if (typeof entrada !== 'string') return error(`Escribe un número ${rango}.`);
  if (entrada.length > MAX_CARACTERES_ENTERO) return error(`Escribe solo un número ${rango}.`);
  const texto = entrada.trim();
  if (texto === '') return error(`Escribe un número ${rango}.`);
  if (!ENTERO_SOLO.test(texto))
    return error(`Solo un número entero ${rango}, sin signos ni letras.`);
  const valor = Number(texto);
  if (valor < min || valor > max) {
    return error(`${String(valor)} está fuera del rango: usa un número ${rango}.`);
  }
  return ok(valor);
}

// ---------------------------------------------------------------------------
// Ordenación y búsqueda (Hito 6). Los datos de cada simulador se validan con
// validarListaEnteros y los topes de su motor (TOPES_BARRAS, TOPES_CUBETAS,
// TOPES_BUSQUEDA, TOPES_HASH: los del HTML original). Aquí, el número que se
// busca (puede ser negativo) y el tamaño de la tabla hash (lista blanca).

/**
 * Valida un solo entero escrito, con signo menos si el rango lo admite («-5»,
 * « 23 »). Mismas reglas que validarListaEnteros: solo dígitos ASCII y un signo
 * delante, hasta 6 cifras, dentro de [min, max].
 */
export function validarEnteroConSigno(
  entrada: unknown,
  min: number,
  max: number,
): Resultado<number> {
  const rango = `de ${String(min)} a ${String(max)}`;
  if (typeof entrada !== 'string') return error(`Escribe un número ${rango}.`);
  if (entrada.length > MAX_CARACTERES_ENTERO) return error(`Escribe solo un número ${rango}.`);
  // Solo espacios y tabuladores ASCII alrededor: trim() también quitaría U+00A0 o U+2028.
  if (/^[ \t]*$/.test(entrada)) return error(`Escribe un número ${rango}.`);
  const texto = /^[ \t]*(-?[0-9]{1,6})[ \t]*$/.exec(entrada)?.[1];
  if (texto === undefined) {
    return error(`Solo un número entero ${rango}, sin otros signos ni letras.`);
  }
  const r = validarListaEnteros(texto, { min, max, maxCantidad: 1 });
  if (!r.ok) return error(r.error);
  const [valor] = r.valor;
  // Con maxCantidad 1 y un texto ya comprobado, siempre hay un valor: si no, es un error del código.
  if (valor === undefined) throw new Error('validarEnteroConSigno: lista vacía tras validar');
  return ok(valor);
}

/**
 * Valida el tamaño de la tabla hash elegido en el selector: solo los textos de
 * `permitidos` («5», «7», «11»); cualquier otro, aunque sea un número, no.
 */
export function validarTamanoTabla<const T extends readonly number[]>(
  entrada: unknown,
  permitidos: T,
): Resultado<T[number]> {
  const lista = permitidos.join(', ');
  if (typeof entrada !== 'string') return error(`Elige un tamaño: ${lista}.`);
  const elegido = permitidos.find((m) => String(m) === entrada);
  return elegido === undefined ? error(`Elige un tamaño: ${lista}.`) : ok(elegido);
}

// ---------------------------------------------------------------------------
// Árboles (Hito 7). Las claves se validan con validarListaEnteros y TOPES_ARBOL
// (src/engines/arbol-comun.ts: hasta 12 de 0 a 99) y la clave de una operación
// con validarEnteroConSigno(…, 0, 99). Aquí, el orden del árbol B y la operación
// elegida: listas blancas, como el tamaño de la tabla hash.

/**
 * Valida el orden del árbol B o B+ elegido en el selector: solo los textos de
 * `permitidos` («3», «4»); cualquier otro, aunque sea un número, no.
 */
export function validarOrdenArbol<const T extends readonly number[]>(
  entrada: unknown,
  permitidos: T,
): Resultado<T[number]> {
  const mensaje = `Elige un orden: ${permitidos.join(' o ')}.`;
  if (typeof entrada !== 'string') return error(mensaje);
  const elegido = permitidos.find((m) => String(m) === entrada);
  return elegido === undefined ? error(mensaje) : ok(elegido);
}

/** Valida la operación elegida (un botón o un selector) contra la lista blanca `permitidas`. */
export function validarOperacionArbol<const T extends readonly string[]>(
  entrada: unknown,
  permitidas: T,
): Resultado<T[number]> {
  const mensaje = 'Elige una operación de la lista.';
  if (typeof entrada !== 'string') return error(mensaje);
  const elegida = permitidas.find((o) => o === entrada);
  return elegida === undefined ? error(mensaje) : ok(elegida);
}

// ---------------------------------------------------------------------------
// Árbol de llamadas del cambio de monedas (3.1). Dos selectores: el conjunto de
// monedas y el monto. Solo valen los textos exactos de la lista, así que el árbol
// más grande que se puede pedir está probado de antemano (25 llamadas, 7 columnas).

/** Valida el conjunto elegido contra los `permitidos` (por su id: «1-3-4», «1-2-5»). */
export function validarConjuntoMonedas<
  const T extends readonly { readonly id: string; readonly monedas: readonly number[] }[],
>(entrada: unknown, permitidos: T): Resultado<T[number]> {
  const elegido =
    typeof entrada === 'string' ? permitidos.find((c) => c.id === entrada) : undefined;
  return elegido === undefined
    ? error(
        `Elige las monedas de la lista: ${permitidos.map((c) => c.monedas.join(', ')).join(' · ')}.`,
      )
    : ok(elegido);
}

/** Valida el monto elegido: solo «1», «2»… hasta `maximo` (de una cifra). */
export function validarMontoCambio(entrada: unknown, maximo: number): Resultado<number> {
  if (typeof entrada === 'string' && /^[1-9]$/.test(entrada) && Number(entrada) <= maximo) {
    return ok(Number(entrada));
  }
  return error(`Elige un monto de 1 a ${String(maximo)}.`);
}

// ---------------------------------------------------------------------------
// Expresiones de la pila (infija, postfija y paréntesis; SECURITY.md §20.2).
// Texto libre corto: tipo → tope de largo ANTES de recorrer → lista blanca por
// carácter y por modo. Sin regex sobre la entrada: se recorre carácter por
// carácter. Lo que no se admite se nombra con su posición; un carácter invisible
// o de otro alfabeto se muestra como U+XXXX (nunca tal cual).

/** Qué se escribe: una infija (convertir), una postfija (evaluar) o una con paréntesis. */
export type ModoExpresion = 'infija' | 'postfija' | 'parentesis';

/** Tope de caracteres de una expresión. */
export const MAX_CARACTERES_EXPRESION = 60;

/** Lo que se admite en cada modo, dicho como ayuda. */
export const AYUDA_EXPRESION: Readonly<Record<ModoExpresion, string>> = {
  infija:
    'Letras sueltas, números de 0 a 999, + - * / ^ y paréntesis ( ) [ ] { }. Sin signo menos delante de un número: escribe (0 - 5).',
  postfija:
    'Números de 0 a 999 separados por espacios y + - * / ^, sin paréntesis. Para un número negativo, réstalo: 0 5 -.',
  parentesis: 'Paréntesis ( ) [ ] { }; lo demás (letras, números, operadores) se salta.',
};

/** Caracteres tipográficos que se parecen a uno admitido: qué tecla usar en su lugar. */
const TIPOGRAFICOS: ReadonlyMap<number, string> = new Map([
  [0x2212, 'usa el guion -'], // − signo menos
  [0x2010, 'usa el guion -'], // ‐ guion
  [0x2011, 'usa el guion -'], // ‑ guion que no corta
  [0x2013, 'usa el guion -'], // – raya corta
  [0x2014, 'usa el guion -'], // — raya
  [0x00d7, 'usa el asterisco *'], // ×
  [0x00b7, 'usa el asterisco *'], // ·
  [0x22c5, 'usa el asterisco *'], // ⋅
  [0x2217, 'usa el asterisco *'], // ∗
  [0x00f7, 'usa la barra /'], // ÷
  [0x2215, 'usa la barra /'], // ∕
  [0x02c6, 'usa el acento circunflejo ^'], // ˆ
  [0x201c, 'escribe la expresión sin comillas'], // “
  [0x201d, 'escribe la expresión sin comillas'], // ”
  [0x2018, 'escribe la expresión sin comillas'], // ‘
  [0x2019, 'escribe la expresión sin comillas'], // ’
  [0x00ab, 'escribe la expresión sin comillas'], // «
  [0x00bb, 'escribe la expresión sin comillas'], // »
  [0x0022, 'escribe la expresión sin comillas'], // "
  [0x0027, 'escribe la expresión sin comillas'], // '
]);

const esDigito = (c: number): boolean => c >= 0x30 && c <= 0x39;
const esLetra = (c: number): boolean => (c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a);
const esOperador = (c: number): boolean =>
  c === 0x2b || c === 0x2d || c === 0x2a || c === 0x2f || c === 0x5e;
const esParentesis = (c: number): boolean =>
  c === 0x28 || c === 0x29 || c === 0x5b || c === 0x5d || c === 0x7b || c === 0x7d;

/** «U+200B» (cuatro cifras como mínimo). */
export function codigoUnicode(c: number): string {
  return `U+${c.toString(16).toUpperCase().padStart(4, '0')}`;
}

/**
 * Cómo se nombra un carácter en un mensaje: «<» si es ASCII visible o una letra
 * latina con tilde; si no (invisible, de control, de otro alfabeto, emoji…),
 * «U+XXXX». Así un carácter que invierte el texto o no se ve nunca se pinta.
 */
function nombrarCaracter(c: number): string {
  const visible = (c >= 0x21 && c <= 0x7e) || TIPOGRAFICOS.has(c) || (c >= 0xc0 && c <= 0xff);
  return visible ? `«${String.fromCodePoint(c)}»` : `El carácter ${codigoUnicode(c)}`;
}

/**
 * Valida una expresión para el modo dado y la devuelve tal cual (el tokenizador
 * de src/engines/expresiones.ts la recorre después). Errores en lenguaje humano,
 * con la posición (1 = el primer carácter).
 */
export function validarExpresion(entrada: unknown, modo: ModoExpresion): Resultado<string> {
  // El modo lo pone el código, pero se comprueba igual (lista blanca).
  if (!Object.hasOwn(AYUDA_EXPRESION, modo)) {
    throw new Error('Modo de expresión inválido');
  }
  if (typeof entrada !== 'string') return error('Escribe una expresión.');
  // El tope va antes de recorrer nada: un texto enorme no se analiza.
  if (entrada.length > MAX_CARACTERES_EXPRESION) {
    return error(
      `Es demasiado larga: como máximo ${String(MAX_CARACTERES_EXPRESION)} caracteres (tiene ${String(entrada.length)}).`,
    );
  }
  let algo = false;
  let posicion = 0;
  for (let i = 0; i < entrada.length; i += 1) {
    posicion += 1;
    const c = entrada.codePointAt(i) ?? 0;
    // Un carácter fuera del plano básico ocupa dos unidades: se salta la segunda.
    if (c > 0xffff) i += 1;
    if (c === 0x20) continue;
    const donde = `(posición ${String(posicion)})`;
    const pista = TIPOGRAFICOS.get(c);
    if (pista !== undefined) return error(`${nombrarCaracter(c)} ${donde} no se admite: ${pista}.`);
    if (modo === 'postfija' && esLetra(c)) {
      return error(
        `${nombrarCaracter(c)} ${donde}: para evaluar hacen falta números; una letra no tiene valor.`,
      );
    }
    if (modo === 'postfija' && esParentesis(c)) {
      return error(`${nombrarCaracter(c)} ${donde}: la postfija no lleva paréntesis.`);
    }
    if (esDigito(c) || esLetra(c) || esOperador(c) || esParentesis(c)) {
      algo = true;
      continue;
    }
    if (c >= 0xc0 && c <= 0xff) {
      return error(`${nombrarCaracter(c)} ${donde} no se admite: usa letras sin tilde ni ñ.`);
    }
    return error(`${nombrarCaracter(c)} ${donde} no se admite. ${AYUDA_EXPRESION[modo]}`);
  }
  if (!algo) return error('Escribe una expresión.');
  return ok(entrada);
}

// ---------------------------------------------------------------------------
// Grafos (Hito 7): el editor «Tu grafo» no tiene caja de texto libre. Lo único
// que se escribe es la etiqueta de un vértice (hasta 3 letras) y el peso de una
// arista (un entero); los extremos salen de dos selectores y «Dirigido» de un
// interruptor, y aun así se comprueban contra su lista blanca. Las reglas del
// grafo entero (topes, lazos, repetidas) viven en src/lib/editor-grafo.ts.

/** Letras de una etiqueta de vértice (la del motor: `^[A-Z]{1,3}$`). */
export const MAX_LETRAS_ETIQUETA = 3;
/** Tope de caracteres antes de recorrer (letras más algún espacio alrededor). */
export const MAX_CARACTERES_ETIQUETA = 12;

const esEspacioAscii = (c: number): boolean => c === 0x20 || c === 0x09;
const esMayuscula = (c: number): boolean => c >= 0x41 && c <= 0x5a;
const esMinuscula = (c: number): boolean => c >= 0x61 && c <= 0x7a;

/**
 * Valida la etiqueta escrita para un vértice y la devuelve en mayúsculas: de 1 a
 * 3 letras de la A a la Z, con espacios o tabuladores ASCII alrededor si los
 * hay. Las minúsculas ASCII pasan a mayúsculas a mano (no con toUpperCase, que
 * convertiría «ß» en «SS» o «ı» en «I»); tildes, ñ, otros alfabetos y lo
 * invisible se rechazan nombrándolos, sin regex sobre la entrada.
 */
export function validarEtiquetaVertice(entrada: unknown): Resultado<string> {
  const ayuda = 'de 1 a 3 letras de la A a la Z';
  if (typeof entrada !== 'string') return error(`Escribe una etiqueta ${ayuda}.`);
  if (entrada.length > MAX_CARACTERES_ETIQUETA) {
    return error(`La etiqueta es demasiado larga: ${ayuda}.`);
  }
  let inicio = 0;
  let fin = entrada.length;
  while (inicio < fin && esEspacioAscii(entrada.charCodeAt(inicio))) inicio += 1;
  while (fin > inicio && esEspacioAscii(entrada.charCodeAt(fin - 1))) fin -= 1;
  if (inicio === fin) return error(`Escribe una etiqueta ${ayuda}.`);

  let etiqueta = '';
  // La posición se cuenta en el campo, con los espacios del principio.
  let posicion = inicio;
  for (let i = inicio; i < fin; i += 1) {
    posicion += 1;
    const c = entrada.codePointAt(i) ?? 0;
    if (c > 0xffff) i += 1;
    const donde = `(posición ${String(posicion)})`;
    if (esMayuscula(c)) {
      etiqueta += String.fromCharCode(c);
    } else if (esMinuscula(c)) {
      etiqueta += String.fromCharCode(c - 0x20);
    } else if (esEspacioAscii(c)) {
      return error(`La etiqueta va sin espacios en medio: ${ayuda}.`);
    } else if (c >= 0xc0 && c <= 0xff && c !== 0xd7 && c !== 0xf7) {
      return error(`${nombrarCaracter(c)} ${donde} no se admite: usa letras sin tilde ni ñ.`);
    } else {
      return error(`${nombrarCaracter(c)} ${donde} no se admite: ${ayuda}.`);
    }
    if (etiqueta.length > MAX_LETRAS_ETIQUETA) {
      return error(`La etiqueta tiene más de ${String(MAX_LETRAS_ETIQUETA)} letras: ${ayuda}.`);
    }
  }
  return ok(etiqueta);
}

/** Tope de caracteres de un peso escrito (con espacios alrededor). */
export const MAX_CARACTERES_PESO = 8;

/**
 * Valida el peso escrito de una arista: un entero de `min` a `max` (los topes
 * del motor, 1 a 99), con espacios o tabuladores ASCII alrededor si los hay.
 * Sin signos, decimales, exponentes ni otros dígitos que los ASCII; como
 * mucho 3 cifras, ceros de delante incluidos («007» sí, «0007» no).
 */
export function validarPesoArista(entrada: unknown, min: number, max: number): Resultado<number> {
  if (
    !Number.isSafeInteger(min) ||
    !Number.isSafeInteger(max) ||
    min < 1 ||
    min > max ||
    max > 999
  ) {
    throw new Error('Opciones de validación inválidas');
  }
  const rango = `de ${String(min)} a ${String(max)}`;
  if (typeof entrada !== 'string') return error(`Escribe el peso: un entero ${rango}.`);
  if (entrada.length > MAX_CARACTERES_PESO) return error(`Escribe solo un peso ${rango}.`);
  let valor = 0;
  let cifras = 0;
  let tras = false;
  for (let i = 0; i < entrada.length; i += 1) {
    const c = entrada.charCodeAt(i);
    if (esEspacioAscii(c)) {
      if (cifras > 0) tras = true;
      continue;
    }
    if (tras && esDigito(c)) return error(`El peso va sin espacios en medio: un entero ${rango}.`);
    if (!esDigito(c) || tras) {
      // «-5»: el signo es lo primero escrito y le siguen cifras.
      if (c === 0x2d && cifras === 0 && esDigito(entrada.charCodeAt(i + 1))) {
        return error(
          `El peso va ${rango}, sin negativos: con un peso negativo, Dijkstra puede dar distancias equivocadas.`,
        );
      }
      return error(`El peso es un entero ${rango}, sin signos, decimales ni letras.`);
    }
    cifras += 1;
    if (cifras > 3)
      return error(`El peso tiene demasiadas cifras: va ${rango}, con 3 cifras como máximo.`);
    valor = valor * 10 + (c - 0x30);
  }
  if (cifras === 0) return error(`Escribe el peso: un entero ${rango}.`);
  if (valor < min || valor > max) {
    return error(
      valor === 0
        ? `El peso va ${rango}: 0 no se admite (en este cuaderno cada arista cuesta al menos 1).`
        : `${String(valor)} está fuera del rango: el peso va ${rango}.`,
    );
  }
  return ok(valor);
}

/**
 * Valida un vértice elegido en un selector («Desde», «Hacia», «Origen» o la «✕»
 * de una ficha) contra la lista blanca de los vértices del grafo: solo un texto
 * idéntico a uno de ellos; nada se convierte ni se recorta.
 */
export function validarVerticeElegido(
  entrada: unknown,
  vertices: readonly string[],
  que: string,
): Resultado<string> {
  const mensaje = `Elige ${que} de la lista de vértices.`;
  if (typeof entrada !== 'string') return error(mensaje);
  const elegido = vertices.find((v) => v === entrada);
  return elegido === undefined ? error(mensaje) : ok(elegido);
}

/** Valida el estado de un interruptor («Dirigido»): solo `true` o `false`. */
export function validarInterruptor(entrada: unknown): Resultado<boolean> {
  return typeof entrada === 'boolean'
    ? ok(entrada)
    : error('El interruptor está encendido o apagado.');
}

// ---------------------------------------------------------------------------
// Texto de la práctica (huecos, código de memoria, trazas). No se interpreta:
// solo se compara (src/lib/practica.ts), se muestra con textContent y no se
// guarda. Aquí solo se ponen topes, sin regex.

export const TOPES_PRACTICA = {
  /** Un hueco de los niveles 1 y 2 o una respuesta de traza. */
  hueco: { caracteres: 120, lineas: 1 },
  /** El código escrito de memoria (nivel 3). */
  memoria: { caracteres: 8000, lineas: 300 },
} as const;

export interface TopesTexto {
  readonly caracteres: number;
  readonly lineas: number;
}

/** Acepta un texto dentro de sus topes de caracteres y de líneas. */
export function validarTextoPractica(entrada: unknown, topes: TopesTexto): Resultado<string> {
  if (typeof entrada !== 'string') return error('Escribe tu respuesta.');
  if (entrada.length > topes.caracteres) {
    return error(`Es demasiado largo: como máximo ${String(topes.caracteres)} caracteres.`);
  }
  let lineas = 1;
  for (let i = 0; i < entrada.length; i += 1) {
    if (entrada.charCodeAt(i) === 10) lineas += 1;
  }
  if (lineas > topes.lineas) {
    return error(
      topes.lineas === 1
        ? 'Escribe la respuesta en una sola línea.'
        : `Son demasiadas líneas: como máximo ${String(topes.lineas)}.`,
    );
  }
  return ok(entrada);
}

// ---------------------------------------------------------------------------
// Validadores pequeños y combinables (datos guardados en el navegador)

/** Acepta solo uno de los valores de la lista (comparación estricta). */
export function unoDe<const T extends readonly (string | number | boolean)[]>(
  permitidos: T,
): Validador<T[number]> {
  return (entrada) =>
    permitidos.includes(entrada as T[number])
      ? ok(entrada as T[number])
      : error('Valor no permitido.');
}

/** Entero seguro dentro de un rango cerrado. */
export function enteroEnRango(min: number, max: number): Validador<number> {
  return (entrada) =>
    typeof entrada === 'number' && Number.isSafeInteger(entrada) && entrada >= min && entrada <= max
      ? ok(entrada)
      : error(`Se esperaba un entero de ${String(min)} a ${String(max)}.`);
}
