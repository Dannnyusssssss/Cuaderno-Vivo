// Tramos con nombre del código del simulador de memoria (Hito 3.4 B,
// DESIGN.md §5 «Encabezado y tramos del código»). Salen del archivo real en el
// build: cada función de primer nivel va de su cabecera a su llave de cierre.
// Nada se escribe a mano, así el encabezado y las filas «↑ Líneas 1–27: …»
// dicen siempre lo que hay. Lo usa SimuladorMemoria.astro; la isla solo copia
// los textos que el build dejó en el HTML.

/** Un tramo del archivo, con las líneas que ocupa (de 1 en adelante, inclusivas). */
export interface Tramo {
  readonly nombre: string;
  readonly desde: number;
  readonly hasta: number;
}

/** Un tramo que se puede elegir en el encabezado, con sus textos ya escritos. */
export interface OpcionTramo extends Tramo {
  /** La función del paso a paso: sus tramos de relleno colapsan. */
  readonly resumir: boolean;
  /** Encabezado: «main() · líneas 28–62 de 62» o «Archivo entero · 62 líneas». */
  readonly rango: string;
  /** Fila de arriba («Líneas 1–27: …»); vacía si el tramo empieza en la línea 1. */
  readonly antes: string;
  /** Fila de abajo; vacía si el tramo llega al final del archivo. */
  readonly despues: string;
}

export const NOMBRE_ARCHIVO_ENTERO = 'Archivo entero';

/** Palabras de C++ que no son nombres de función aunque vayan antes de un paréntesis. */
const NO_FUNCION = new Set(['if', 'while', 'for', 'switch', 'return', 'sizeof', 'catch']);
/**
 * Cabecera de una función de primer nivel (sin sangría) que abre su cuerpo en la
 * misma línea: tipo, nombre (con su clase, si la lleva), parámetros y «{»; puede
 * seguir un comentario. Es el estilo de los ejercicios (llave en la misma línea,
 * cabecera en una línea, también con su lista de inicialización): otras formas
 * (llave en la línea siguiente, parámetros en varias líneas) no se reconocen. Si la función del
 * paso a paso no se reconoce, el build se detiene (tramosDelCodigo).
 */
const CABECERA =
  /^[A-Za-z_][\w:<>,*&\s]*?\b([A-Za-z_]\w*)\s*\([^;{}]*\)\s*(?:const\s*)?\{\s*(?:\/\/.*)?$/;
/** Constante de primer nivel: «const int TAM = 4;». */
const CONSTANTE = /^const\s+[\w:<>*&\s]+?\b([A-Za-z_]\w*)\s*=/;
/** Cierre de una función de primer nivel. */
const CIERRE = /^\}\s*;?\s*$/;

/** Las funciones de primer nivel del archivo, en orden. */
export function funcionesDelArchivo(lineas: readonly string[]): Tramo[] {
  const funciones: Tramo[] = [];
  for (let i = 0; i < lineas.length; i++) {
    const nombre = CABECERA.exec(lineas[i] ?? '')?.[1];
    if (nombre === undefined || NO_FUNCION.has(nombre)) continue;
    const fin = lineas.findIndex((l, j) => j > i && CIERRE.test(l));
    if (fin === -1) continue;
    funciones.push({ nombre: `${nombre}()`, desde: i + 1, hasta: fin + 1 });
    i = fin;
  }
  return funciones;
}

/** Una función que se puede practicar sola en el nivel 3 de los huecos. */
export interface FuncionPractica extends Tramo {
  /** Lo que dice el selector: el nombre con sus parámetros, «operator+(const Fraccion& otra)». */
  readonly etiqueta: string;
}

/**
 * Cabecera de una definición de primer nivel para la práctica: como CABECERA,
 * pero también reconoce destructores (`Clase::~Clase()`) y operadores
 * (`Clase::operator+`, `operator<<`), con la clase opcional y con plantilla
 * (`Vector<T>::`), y constructores con lista de inicialización
 * (`Clase::Clase(int n) : num(n) {`). Los parámetros no llevan paréntesis (así
 * la lista de inicialización no se confunde con ellos). Como CABECERA, la
 * cabecera va en una línea con su llave. Va aparte de CABECERA para no cambiar
 * los tramos del simulador. Grupos: 1 clase, 2 nombre, 3 parámetros, 4 const.
 * Solo lee archivos del repositorio.
 */
const CABECERA_PRACTICA =
  /^(?:[A-Za-z_][\w<>,*&\s]*?[\s*&])?(?:([A-Za-z_]\w*)(?:<[\w\s,]*>)?::)?(~?[A-Za-z_]\w*|operator\s*(?:\(\)|\[\]|[-+*/%=<>!&|^~]+))\s*\(([^;{}()]*)\)\s*(const\s*)?(?::[^{;]*)?\{\s*(?:\/\/.*)?$/;

/**
 * Las funciones y métodos definidos en el archivo (de su cabecera a su llave de
 * cierre, con la línea `template <…>` de arriba si la llevan), para practicar
 * uno solo en el nivel 3. La etiqueta lleva el nombre, los parámetros y `const`
 * («getNum() const»); si dos coinciden (métodos iguales de clases distintas en
 * el mismo archivo), las dos llevan su clase delante. Solo lanza si dos
 * definiciones son idénticas, que tampoco compilaría.
 */
export function funcionesParaPracticar(lineas: readonly string[]): FuncionPractica[] {
  const halladas: (FuncionPractica & { readonly clase: string })[] = [];
  for (let i = 0; i < lineas.length; i++) {
    const m = CABECERA_PRACTICA.exec(lineas[i] ?? '');
    const nombre = m?.[2];
    if (nombre === undefined || NO_FUNCION.has(nombre)) continue;
    const fin = lineas.findIndex((l, j) => j > i && CIERRE.test(l));
    if (fin === -1) continue;
    const conPlantilla = i > 0 && /^template\s*</.test(lineas[i - 1] ?? '');
    const parametros = (m?.[3] ?? '').trim().split(/\s+/).join(' ');
    const constante = m?.[4] === undefined ? '' : ' const';
    halladas.push({
      nombre: `${nombre}()`,
      etiqueta: `${nombre.split(/\s+/).join('')}(${parametros})${constante}`,
      clase: m?.[1] ?? '',
      desde: conPlantilla ? i : i + 1,
      hasta: fin + 1,
    });
    i = fin;
  }
  const repetida = (e: string) => halladas.filter((f) => f.etiqueta === e).length > 1;
  const funciones = halladas.map(({ clase, ...f }) => ({
    ...f,
    etiqueta: repetida(f.etiqueta) && clase !== '' ? `${clase}::${f.etiqueta}` : f.etiqueta,
  }));
  const etiquetas = funciones.map((f) => f.etiqueta);
  const doble = etiquetas.find((e, k) => etiquetas.indexOf(e) !== k);
  if (doble !== undefined) {
    throw new Error(`funcionesParaPracticar: «${doble}» aparece dos veces.`);
  }
  return funciones;
}

/** «a», «a y b», «a, b y c»; «e» en vez de «y» ante el sonido i («e intercambiarValor()»). */
export function unirConY(partes: readonly string[]): string {
  if (partes.length <= 1) return partes[0] ?? '';
  const ultima = partes.at(-1) ?? '';
  const conjuncion = /^(i(?![aeou])|hi(?![aeou]))/i.test(ultima) ? 'e' : 'y';
  return `${partes.slice(0, -1).join(', ')} ${conjuncion} ${ultima}`;
}

/** La línea sin cadenas ni comentario de línea (para buscar llamadas y código). */
function sinComentarios(linea: string): string {
  return linea.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""').replace(/\/\/.*$/, '');
}

/** Lo que se nombra cuando una línea tiene código que no es #include, constante ni función. */
export const OTRAS_DECLARACIONES = 'otras declaraciones';

/**
 * Qué hay en las líneas desde..hasta, en orden de aparición: #include, constantes
 * y funciones (una función cuenta entera, aunque el rango la corte). `using
 * namespace` va con los #include y no se nombra aparte. Una línea con otro código
 * se nombra como «otras declaraciones»: nunca se calla.
 */
export function contenidoDe(lineas: readonly string[], desde: number, hasta: number): string[] {
  const partes: string[] = [];
  const agregar = (parte: string): void => {
    if (!partes.includes(parte)) partes.push(parte);
  };
  const funciones = funcionesDelArchivo(lineas);
  let enComentario = false;
  for (let n = desde; n <= hasta; n++) {
    const funcion = funciones.find((f) => n >= f.desde && n <= f.hasta);
    if (funcion !== undefined) {
      agregar(funcion.nombre);
      continue;
    }
    // Fuera de los comentarios de bloque /* … */ y de los de línea, ¿queda código?
    let codigo = lineas[n - 1] ?? '';
    if (enComentario) {
      const fin = codigo.indexOf('*/');
      if (fin === -1) continue;
      enComentario = false;
      codigo = codigo.slice(fin + 2);
    }
    codigo = codigo.replace(/\/\*.*?\*\//g, '');
    const abre = codigo.indexOf('/*');
    if (abre !== -1) {
      enComentario = true;
      codigo = codigo.slice(0, abre);
    }
    codigo = sinComentarios(codigo).trim();
    if (codigo === '') continue;
    if (/^#include\b/.test(codigo) || /^using\s+namespace\b/.test(codigo)) {
      agregar('#include');
      continue;
    }
    agregar(CONSTANTE.exec(codigo)?.[1] ?? OTRAS_DECLARACIONES);
  }
  return partes;
}

/** «Línea 7» o «Líneas 1–27». */
function lineasDe(desde: number, hasta: number): string {
  return desde === hasta ? `Línea ${String(desde)}` : `Líneas ${String(desde)}–${String(hasta)}`;
}

/** Fila que dice qué queda fuera de la vista; vacía si no queda nada. */
export function textoFuera(lineas: readonly string[], desde: number, hasta: number): string {
  if (desde > hasta) return '';
  const partes = contenidoDe(lineas, desde, hasta);
  const que = partes.length === 0 ? 'comentarios y líneas en blanco' : unirConY(partes);
  const verlas = desde === hasta ? 'verla' : 'verlas';
  return `${lineasDe(desde, hasta)}: ${que}. Elige «${NOMBRE_ARCHIVO_ENTERO}» para ${verlas}.`;
}

function opcion(lineas: readonly string[], tramo: Tramo, resumir: boolean): OpcionTramo {
  const total = lineas.length;
  const entero = tramo.desde === 1 && tramo.hasta === total;
  return {
    ...tramo,
    resumir,
    rango: entero
      ? `${NOMBRE_ARCHIVO_ENTERO} · ${String(total)} líneas`
      : `${tramo.nombre} · líneas ${String(tramo.desde)}–${String(tramo.hasta)} de ${String(total)}`,
    antes: textoFuera(lineas, 1, tramo.desde - 1),
    despues: textoFuera(lineas, tramo.hasta + 1, total),
  };
}

/**
 * Los tramos que se pueden elegir para un código de archivo: la función del paso
 * a paso (`foco`, que debe ser exactamente una función del archivo), las
 * funciones del mismo archivo que llama y el archivo entero. Lanza un Error que
 * nombra la variante si el foco no es una función.
 */
export function tramosDelCodigo(
  lineas: readonly string[],
  foco: { readonly desde: number; readonly hasta: number },
  nombre: string,
): OpcionTramo[] {
  const funciones = funcionesDelArchivo(lineas);
  const principal = funciones.find((f) => f.desde === foco.desde && f.hasta === foco.hasta);
  if (principal === undefined) {
    throw new Error(
      `${nombre}: el código mostrado (líneas ${String(foco.desde)}–${String(foco.hasta)}) no es una función entera del archivo.`,
    );
  }
  // Las llamadas directas del cuerpo (sin la cabecera ni los comentarios): «leerEntero(»
  // cuenta; una función con sobrecargas sale una vez.
  const cuerpo = lineas.slice(principal.desde, principal.hasta).map(sinComentarios).join('\n');
  const llamadas = funciones.filter(
    (f, i) =>
      f.nombre !== principal.nombre &&
      funciones.findIndex((g) => g.nombre === f.nombre) === i &&
      new RegExp(`\\b${f.nombre.slice(0, -2)}\\s*\\(`).test(cuerpo),
  );
  const opciones = [
    opcion(lineas, principal, true),
    ...llamadas.map((f) => opcion(lineas, f, false)),
  ];
  if (principal.desde !== 1 || principal.hasta !== lineas.length) {
    opciones.push(
      opcion(lineas, { nombre: NOMBRE_ARCHIVO_ENTERO, desde: 1, hasta: lineas.length }, false),
    );
  }
  return opciones;
}

/**
 * Lee el rango «desde-hasta» que el build escribe en cada botón de tramo. Devuelve
 * null si no son dos enteros con 1 ≤ desde ≤ hasta (la isla, entonces, no monta).
 */
export function leerRangoTramo(
  texto: string | undefined,
): { readonly desde: number; readonly hasta: number } | null {
  const m = /^([1-9]\d{0,4})-([1-9]\d{0,4})$/.exec(texto ?? '');
  if (m === null) return null;
  const desde = Number(m[1]);
  const hasta = Number(m[2]);
  return desde <= hasta ? { desde, hasta } : null;
}
