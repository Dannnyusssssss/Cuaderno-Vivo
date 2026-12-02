// Conversor de notación de punteros del build: `*(a + i)` → `a[i]`.
//
// El código de los ejercicios se escribe y se compila con `*(a + i)`, con su
// equivalente entre corchetes en un comentario al final de la línea
// (`// a[i]`). La vista con corchetes se genera aquí: convierte el código y
// cambia cada comentario de equivalencia por su forma con punteros
// (`// *(a + i)`), así la equivalencia se sigue viendo en las dos vistas.
//
// Solo procesa código del repositorio en el build (nunca texto del lector).
// Recorre los tokens del tokenizador propio, así nunca toca cadenas, caracteres
// ni comentarios por accidente. Ante la duda no convierte: deja `*(…)` tal cual,
// que también es C++ válido. check-cpp compila la versión convertida y exige la
// misma salida que la original.

import { tokenizar } from './tokenizador-cpp.ts';

/** Error del conversor: detiene el build o la verificación con un mensaje claro. */
export class ErrorNotacion extends Error {
  override name = 'ErrorNotacion';
}

/** Tamaño máximo de un archivo a convertir (los del curso pesan unos pocos KB). */
export const TOPE_CARACTERES = 200_000;
/** Anidamiento máximo de `*( … )` dentro de `*( … )`. */
export const TOPE_ANIDAMIENTO = 32;

/** Un carácter de código o un token opaco entero (comentario o cadena). */
interface Unidad {
  readonly texto: string;
  readonly opaca: boolean;
}

/** Palabras tras las que un `*` es unario (desreferencia), no multiplicación. */
const PALABRAS_ANTES_DE_OPERANDO = new Set([
  'return',
  'delete',
  'case',
  'throw',
  'sizeof',
  'else',
  'do',
  'and',
  'or',
  'not',
  'xor',
  'bitand',
  'bitor',
  'compl',
  'not_eq',
  'and_eq',
  'or_eq',
  'xor_eq',
]);

/** Palabras cuyo paréntesis va seguido de una sentencia: `if (x) *(a + i) = 0;`. */
const PALABRAS_DE_CONTROL = new Set(['if', 'while', 'for', 'switch']);

/** Palabras reservadas que no pueden ser la base de un índice (salvo `this`). */
const NO_SON_BASE = new Set([...PALABRAS_ANTES_DE_OPERANDO, ...PALABRAS_DE_CONTROL, 'new', 'NULL']);

/** Caracteres prohibidos fuera de paréntesis en el desplazamiento de `*(a + …)`. */
const PROHIBIDOS_EN_DESPLAZAMIENTO = new Set([
  '?',
  ',',
  '=',
  '<',
  '>',
  '&',
  '|',
  '^',
  ';',
  '{',
  '}',
]);

const esLetra = (c: string) => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_';
const esDigito = (c: string) => c >= '0' && c <= '9';
const esDePalabra = (c: string) => esLetra(c) || esDigito(c);
const esEspacio = (c: string) => c === ' ' || c === '\t' || c === '\r' || c === '\n';

const codigo = (u: Unidad | undefined, c: string) => u !== undefined && !u.opaca && u.texto === c;

function aUnidades(texto: string): Unidad[] {
  const unidades: Unidad[] = [];
  for (const token of tokenizar(texto)) {
    if (token.tipo === 'comentario' || token.tipo === 'cadena') {
      unidades.push({ texto: token.texto, opaca: true });
    } else {
      for (const c of token.texto) unidades.push({ texto: c, opaca: false });
    }
  }
  return unidades;
}

const unir = (unidades: readonly Unidad[]) => unidades.map((u) => u.texto).join('');
/** Una unidad de código de un solo carácter (signos que agrega el conversor). */
const signo = (c: string): Unidad => ({ texto: c, opaca: false });

/** Índice del cierre que corresponde a la apertura en `inicio`; -1 si no cierra. */
function cierre(unidades: readonly Unidad[], inicio: number, abre: string, cierra: string): number {
  let profundidad = 0;
  for (let i = inicio; i < unidades.length; i++) {
    const u = unidades[i];
    if (codigo(u, abre)) profundidad += 1;
    else if (codigo(u, cierra)) {
      profundidad -= 1;
      if (profundidad === 0) return i;
    }
  }
  return -1;
}

/** Índice de la apertura que corresponde al cierre en `fin`; -1 si no abre. */
function apertura(unidades: readonly Unidad[], fin: number, abre: string, cierra: string): number {
  let profundidad = 0;
  for (let i = fin; i >= 0; i--) {
    const u = unidades[i];
    if (codigo(u, cierra)) profundidad += 1;
    else if (codigo(u, abre)) {
      profundidad -= 1;
      if (profundidad === 0) return i;
    }
  }
  return -1;
}

/** Índice de la última unidad significativa antes de `fin` (salta espacios y comentarios). */
function anteriorSignificativa(unidades: readonly Unidad[], fin: number): number {
  for (let i = fin - 1; i >= 0; i--) {
    const u = unidades[i];
    if (u === undefined) return -1;
    if (u.opaca ? u.texto.startsWith('/') : esEspacio(u.texto)) continue;
    return i;
  }
  return -1;
}

/** Palabra que termina en `fin` (inclusive), o '' si ahí no termina una palabra. */
function palabraQueTermina(unidades: readonly Unidad[], fin: number): string {
  let inicio = fin;
  while (inicio >= 0) {
    const u = unidades[inicio];
    if (u === undefined || u.opaca || !esDePalabra(u.texto)) break;
    inicio -= 1;
  }
  return unir(unidades.slice(inicio + 1, fin + 1));
}

/**
 * ¿Lo que empieza en `posicion` está donde va un operando (y no tras uno)?
 * Decide si un `*` es desreferencia y si un `(` es de agrupar (no una llamada).
 * Ante la duda responde false: entonces no se convierte nada.
 */
function enPosicionDeOperando(unidades: readonly Unidad[], posicion: number): boolean {
  const i = anteriorSignificativa(unidades, posicion);
  if (i === -1) return true;
  const u = unidades[i];
  if (u === undefined || u.opaca) return false;
  const c = u.texto;
  if (esDePalabra(c)) {
    const palabra = palabraQueTermina(unidades, i);
    return !esDigito(palabra[0] ?? '0') && PALABRAS_ANTES_DE_OPERANDO.has(palabra);
  }
  if (c === ']') return false;
  if (c === ')') {
    const abre = apertura(unidades, i, '(', ')');
    if (abre === -1) return false;
    const antes = anteriorSignificativa(unidades, abre);
    return antes !== -1 && PALABRAS_DE_CONTROL.has(palabraQueTermina(unidades, antes));
  }
  if (c === '+' || c === '-') {
    // `x++ *(a + i)` es multiplicación; `x + *(a + i)` no.
    const previo = unidades[i - 1];
    if (codigo(previo, c)) return incrementoEsPrefijo(unidades, i - 1);
  }
  return true;
}

/** `++`/`--` que empieza en `inicio`: true si es prefijo (`++*p`), false si sufijo (`x++`). */
function incrementoEsPrefijo(unidades: readonly Unidad[], inicio: number): boolean {
  const i = anteriorSignificativa(unidades, inicio);
  if (i === -1) return true;
  const c = unidades[i]?.texto ?? '';
  return !(esDePalabra(c) || c === ')' || c === ']');
}

/**
 * Longitud de una cadena de acceso al principio de `unidades`: `a`, `o.datos`,
 * `this->datos`, `p->hijos`, `m[i]`. 0 si no empieza con una.
 */
function largoDeCadena(unidades: readonly Unidad[]): number {
  let i = 0;
  for (;;) {
    const inicio = i;
    while (i < unidades.length && !unidades[i]?.opaca && esDePalabra(unidades[i]?.texto ?? '')) {
      i += 1;
    }
    const palabra = unir(unidades.slice(inicio, i));
    if (palabra === '' || esDigito(palabra[0] ?? '') || NO_SON_BASE.has(palabra)) return 0;
    // Índices ya escritos o ya convertidos: `*(m[i] + j)` es `m[i][j]`.
    while (codigo(unidades[i], '[')) {
      const fin = cierre(unidades, i, '[', ']');
      if (fin === -1) return 0;
      i = fin + 1;
    }
    if (codigo(unidades[i], '.') && esLetra(unidades[i + 1]?.texto ?? '')) {
      i += 1;
    } else if (codigo(unidades[i], '-') && codigo(unidades[i + 1], '>')) {
      i += 2;
    } else {
      return i;
    }
  }
}

/** El desplazamiento no tiene operadores de menor precedencia que `+` fuera de paréntesis. */
function desplazamientoSeguro(unidades: readonly Unidad[]): boolean {
  if (unidades.every((u) => !u.opaca && esEspacio(u.texto))) return false;
  let profundidad = 0;
  for (let i = 0; i < unidades.length; i++) {
    const u = unidades[i];
    if (u === undefined || u.opaca) return false;
    const c = u.texto;
    if (c === '(' || c === '[') profundidad += 1;
    else if (c === ')' || c === ']') profundidad -= 1;
    else if (profundidad === 0 && PROHIBIDOS_EN_DESPLAZAMIENTO.has(c)) {
      const esFlecha = c === '>' && codigo(unidades[i - 1], '-');
      if (!esFlecha) return false;
    }
  }
  return profundidad === 0;
}

/** `a + i` → `a[i]`; null si el interior no tiene esa forma. */
function comoIndice(interior: readonly Unidad[]): Unidad[] | null {
  const largo = largoDeCadena(interior);
  if (largo === 0) return null;
  let i = largo;
  while (codigo(interior[i], ' ')) i += 1;
  if (!codigo(interior[i], '+')) return null;
  if (codigo(interior[i + 1], '+') || codigo(interior[i + 1], '=')) return null;
  i += 1;
  while (codigo(interior[i], ' ')) i += 1;
  const desplazamiento = interior.slice(i);
  if (!desplazamientoSeguro(desplazamiento)) return null;
  return [...interior.slice(0, largo), signo('['), ...desplazamiento, signo(']')];
}

function convertirDesreferencias(unidades: readonly Unidad[], profundidad: number): Unidad[] {
  if (profundidad > TOPE_ANIDAMIENTO) {
    throw new ErrorNotacion(`más de ${String(TOPE_ANIDAMIENTO)} niveles de *( … ) anidados.`);
  }
  const salida: Unidad[] = [];
  let i = 0;
  while (i < unidades.length) {
    const u = unidades[i];
    if (u === undefined) break;
    if (
      codigo(u, '*') &&
      codigo(unidades[i + 1], '(') &&
      enPosicionDeOperando(salida, salida.length)
    ) {
      const fin = cierre(unidades, i + 1, '(', ')');
      if (fin === -1) throw new ErrorNotacion('un «*(» sin su «)».');
      const interior = convertirDesreferencias(unidades.slice(i + 2, fin), profundidad + 1);
      // `*(a + i)->x`, `.x`, `[0]` o `(…)`: el sufijo se aplica antes que el `*`
      // (es `*((a + i)->x)`), así que `a[i]->x` cambiaría el significado. No se toca.
      let j = fin + 1;
      while (codigo(unidades[j], ' ')) j += 1;
      const conSufijo =
        codigo(unidades[j], '.') ||
        codigo(unidades[j], '[') ||
        codigo(unidades[j], '(') ||
        (codigo(unidades[j], '-') && codigo(unidades[j + 1], '>'));
      const indice = conSufijo ? null : comoIndice(interior);
      salida.push(...(indice ?? [u, signo('('), ...interior, signo(')')]));
      i = fin + 1;
    } else {
      salida.push(u);
      i += 1;
    }
  }
  return salida;
}

/** ¿`unidades` es exactamente una cadena de acceso seguida de uno o más `[…]`? */
function esAccesoConIndices(unidades: readonly Unidad[]): boolean {
  const largo = largoDeCadena(unidades);
  return largo > 0 && largo === unidades.length && codigo(unidades.at(-1), ']');
}

/** `(a[i])->` → `a[i]->` (los paréntesis ya no hacen falta). */
function quitarParentesisAntesDeFlecha(unidades: readonly Unidad[]): Unidad[] {
  const salida: Unidad[] = [];
  let i = 0;
  while (i < unidades.length) {
    const u = unidades[i];
    if (u === undefined) break;
    if (codigo(u, '(') && enPosicionDeOperando(salida, salida.length)) {
      const fin = cierre(unidades, i, '(', ')');
      const flecha = codigo(unidades[fin + 1], '-') && codigo(unidades[fin + 2], '>');
      if (fin !== -1 && flecha) {
        const interior = quitarParentesisAntesDeFlecha(unidades.slice(i + 1, fin));
        if (esAccesoConIndices(interior)) {
          salida.push(...interior);
          i = fin + 1;
          continue;
        }
      }
    }
    salida.push(u);
    i += 1;
  }
  return salida;
}

function comprobarTamano(texto: string): void {
  if (texto.length > TOPE_CARACTERES) {
    throw new ErrorNotacion(`el texto supera ${String(TOPE_CARACTERES)} caracteres.`);
  }
}

/** Convierte las expresiones `*(a + i)` del código a `a[i]`, sin tocar comentarios ni cadenas. */
export function convertirExpresiones(texto: string): string {
  comprobarTamano(texto);
  const convertidas = convertirDesreferencias(aUnidades(texto), 0);
  return unir(quitarParentesisAntesDeFlecha(convertidas));
}

/**
 * Inverso, para los comentarios de equivalencia: `a[i]` → `*(a + i)` y
 * `a[i]->` → `(*(a + i))->`. Recorre con la misma lógica de tokens.
 */
export function aPunteros(fragmento: string): string {
  comprobarTamano(fragmento);
  return unir(convertirIndices(aUnidades(fragmento), 0));
}

function convertirIndices(unidades: readonly Unidad[], profundidad: number): Unidad[] {
  if (profundidad > TOPE_ANIDAMIENTO) {
    throw new ErrorNotacion(`más de ${String(TOPE_ANIDAMIENTO)} niveles de […] anidados.`);
  }
  // Cada elemento de `salida` es una pieza; una conversión queda como una sola
  // pieza para poder encadenar `a[i][j]` → `*(*(a + i) + j)`.
  const salida: Unidad[] = [];
  let i = 0;
  while (i < unidades.length) {
    const u = unidades[i];
    if (u === undefined) break;
    if (codigo(u, '[')) {
      const base = baseAlFinal(salida);
      const fin = cierre(unidades, i, '[', ']');
      if (base > 0 && fin !== -1) {
        const indice = unir(convertirIndices(unidades.slice(i + 1, fin), profundidad + 1));
        const basePiezas = salida.splice(salida.length - base, base);
        const flecha = codigo(unidades[fin + 1], '-') && codigo(unidades[fin + 2], '>');
        const expresion = `*(${unir(basePiezas)} + ${indice})`;
        salida.push({ texto: flecha ? `(${expresion})` : expresion, opaca: true });
        i = fin + 1;
        continue;
      }
    }
    salida.push(u);
    i += 1;
  }
  return salida;
}

/** Cuántas piezas del final de `salida` forman la base de un índice (0 si ninguna). */
function baseAlFinal(salida: readonly Unidad[]): number {
  const ultima = salida.at(-1);
  if (ultima === undefined) return 0;
  // Una conversión anterior (`a[i]` ya convertido) es la base de `a[i][j]`.
  if (ultima.opaca && ultima.texto.startsWith('*(')) return 1;
  // Cadena de acceso hacia atrás: `datos`, `o.datos`, `this->datos`.
  let fin = salida.length;
  for (;;) {
    let inicio = fin;
    while (
      inicio > 0 &&
      !salida[inicio - 1]?.opaca &&
      esDePalabra(salida[inicio - 1]?.texto ?? '')
    ) {
      inicio -= 1;
    }
    const palabra = unir(salida.slice(inicio, fin));
    if (palabra === '' || esDigito(palabra[0] ?? '') || NO_SON_BASE.has(palabra)) return 0;
    if (codigo(salida[inicio - 1], '.')) {
      fin = inicio - 1;
    } else if (codigo(salida[inicio - 1], '>') && codigo(salida[inicio - 2], '-')) {
      fin = inicio - 2;
    } else {
      return salida.length - inicio;
    }
  }
}

const sinEspacios = (texto: string) => texto.replace(/\s/g, '');

/**
 * Vista con corchetes de un archivo entero: convierte el código y, en cada línea
 * que cambió, pasa su comentario de equivalencia (`// a[i]`) a la forma con
 * punteros (`// *(a + i)`), con el `//` en la misma columna. Comprueba que cada
 * comentario de equivalencia dice lo mismo que el código; si no, ErrorNotacion
 * (con el número de línea).
 */
export function aCorchetes(texto: string): string {
  const convertido = convertirExpresiones(texto);
  if (convertido === texto) return texto;
  const originales = texto.split('\n');
  const convertidas = convertido.split('\n');
  if (originales.length !== convertidas.length) {
    throw new ErrorNotacion('la conversión cambió la cantidad de líneas.');
  }
  return convertidas
    .map((linea, n) => {
      const original = originales[n] ?? '';
      return linea === original ? linea : conComentarioAPunteros(original, linea, n + 1);
    })
    .join('\n');
}

/** Separa una línea en código y comentario de línea final (`//…`), si lo tiene. */
function partirComentario(linea: string): { codigo: string; comentario: string | null } {
  const tokens = tokenizar(linea);
  const ultimo = tokens.at(-1);
  if (ultimo?.tipo !== 'comentario' || !ultimo.texto.startsWith('//')) {
    return { codigo: linea, comentario: null };
  }
  return { codigo: linea.slice(0, linea.length - ultimo.texto.length), comentario: ultimo.texto };
}

function conComentarioAPunteros(original: string, convertida: string, numero: number): string {
  const conv = partirComentario(convertida);
  if (conv.comentario === null) return convertida;
  const cuerpo = conv.comentario.slice(2).trim();
  // Solo es de equivalencia si tiene corchetes y ninguna forma con punteros.
  if (!cuerpo.includes('[') || cuerpo.includes('*(')) return convertida;
  const codigoOriginal = partirComentario(original).codigo;
  const punteros = aPunteros(cuerpo);
  const coincide =
    sinEspacios(conv.codigo).includes(sinEspacios(cuerpo)) &&
    sinEspacios(codigoOriginal).includes(sinEspacios(punteros));
  if (!coincide) {
    throw new ErrorNotacion(
      `línea ${String(numero)}: el comentario «${cuerpo}» no dice lo mismo que el código.`,
    );
  }
  const codigoConv = conv.codigo.trimEnd();
  const columna = original.length - (partirComentario(original).comentario ?? '').length;
  const relleno = Math.max(1, columna - codigoConv.length);
  return `${codigoConv}${' '.repeat(relleno)}// ${punteros}`;
}

/** ¿El archivo cambia en la vista con corchetes? */
export function cambiaConCorchetes(texto: string): boolean {
  return convertirExpresiones(texto) !== texto;
}
