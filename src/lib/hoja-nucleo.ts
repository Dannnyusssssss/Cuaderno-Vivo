// Hoja del código núcleo de una unidad (modo Repaso rápido, DOMAIN.md §5 y
// DESIGN.md §5): lo que suelen pedir escribir en el examen, sacado en el build
// de los archivos reales de cpp/ (nada se escribe a mano) y sin comentarios.
//
// Por cada símbolo del `nucleo` de un meta.json:
// - una clase («Nodo»): su declaración en el .h (de «class» a «};», con el
//   «template <…>» de encima) y todo lo que el .cpp del mismo nombre define de
//   ella (métodos, constructores, destructor y miembros estáticos);
// - un método («Nodo::getDato»): la declaración de la clase y solo esa definición;
// - una función libre («intercambiarValor»): su declaración en el .h y su
//   definición en el .cpp.
// Sin guardas ni #include. Los tramos de un mismo archivo separados solo por
// líneas en blanco o de comentario se unen.
//
// Cómo se encuentra: el archivo se parte en sus elementos de primer nivel
// contando llaves sobre el texto sin comentarios, cadenas ni preprocesador (así
// da igual dónde va la llave, si el constructor tiene lista de inicialización o
// si la definición cabe en una línea). El nombre de cada uno es lo que va justo
// antes de su primer «(». Si un símbolo no aparece o le falta la definición, el
// build se detiene.

import { leerArchivo, leerMeta } from './ejercicios-cpp.ts';
import type { Unidad } from './esquemas-contenido.ts';
import { lineasResaltadas, sangriaDe, type Fragmento } from './lineas-cpp.ts';
import { SIMBOLO_NUCLEO } from './meta-ejercicio.ts';
import { aCorchetes } from './notacion-cpp.ts';
import { ordenarPorNivel } from './propuestos.ts';
import { tokenizar } from './tokenizador-cpp.ts';
import { unirConY } from './tramos-codigo.ts';

export interface LineaHoja {
  readonly sangria: number;
  readonly fragmentos: readonly Fragmento[];
}

export interface VistaHoja {
  readonly vista: 'unica' | 'punteros' | 'corchetes';
  readonly lineas: readonly LineaHoja[];
}

export interface FragmentoHoja {
  readonly archivo: string;
  /** Primera y última línea del archivo (desde 1), inclusivas. */
  readonly desde: number;
  readonly hasta: number;
  /** «Nodo.h · líneas 5–21 de 23» o «Nodo.cpp · archivo entero». */
  readonly rotulo: string;
  readonly vistas: readonly VistaHoja[];
}

export interface EjercicioHoja {
  readonly ruta: string;
  readonly titulo: string;
  /** «Núcleo: la clase Nodo.» */
  readonly nucleo: string;
  readonly fragmentos: readonly FragmentoHoja[];
}

/** Líneas de un archivo, desde 0, inclusivas. */
export interface Rango {
  readonly desde: number;
  readonly hasta: number;
}

/** Un elemento de primer nivel de un archivo C++. */
export interface Elemento extends Rango {
  /** El texto hasta su primera llave o su «;», con los espacios juntados. */
  readonly cabecera: string;
  /** Tiene cuerpo entre llaves (una definición, una clase). */
  readonly cuerpo: boolean;
  /** Lo que va justo antes de su primer «(», sin argumentos de plantilla: «Nodo::getDato». */
  readonly nombre: string | undefined;
}

/** Un símbolo del núcleo: «Clase», «Clase::metodo», «Clase::~Clase», «funcion» u «operator<<». */
const SIMBOLO = SIMBOLO_NUCLEO;
const IDENTIFICADOR = String.raw`~?[A-Za-z_]\w*`;
const PLANTILLA = String.raw`(?:\s*<[^<>();{}]*>)?`;
const OPERADOR = String.raw`operator\s*(?:\(\)|\[\]|[-+*/%^&|~!=<>,]+|new|delete)`;
/**
 * Un nombre seguido de «(»: con su cualificación y sus argumentos de plantilla
 * («Caja<T>::get»), y también un operador («Arreglo::operator=»).
 */
const NOMBRE = new RegExp(
  String.raw`((?:${IDENTIFICADOR}${PLANTILLA}\s*::\s*)*(?:${OPERADOR}|${IDENTIFICADOR}${PLANTILLA}))\s*\(`,
);
const CLASE = /^(?:template\s*<[^>]*>\s*)?(?:class|struct)\s+([A-Za-z_]\w*)\b/;

export function lineasDe(texto: string): string[] {
  const lineas = texto.split('\n');
  if (lineas.at(-1) === '') lineas.pop();
  return lineas;
}

const enBlanco = (l: string): boolean => l.trim() === '';

function tokensFieles(texto: string): ReturnType<typeof tokenizar> {
  const tokens = tokenizar(texto);
  if (tokens.map((t) => t.texto).join('') !== texto) {
    throw new Error('Hoja del núcleo: el tokenizador no reproduce el archivo.');
  }
  return tokens;
}

/**
 * El texto con cada comentario cambiado por sus saltos de línea: las mismas
 * líneas, en el mismo sitio (el tokenizador sabe qué `//` está dentro de una
 * cadena). Lanza si el tokenizador no reproduce el texto.
 */
export function quitarComentarios(texto: string): string {
  return tokensFieles(texto)
    .map((t) => (t.tipo === 'comentario' ? t.texto.replace(/[^\n]/g, '') : t.texto))
    .join('');
}

/**
 * Solo la estructura: comentarios y cadenas en blanco (una llave dentro de
 * "…" o '…' no cuenta) y las líneas de preprocesador vacías. Mismas líneas.
 */
function estructura(texto: string): string[] {
  const enBlancoTodo = (s: string) => s.replace(/[^\n]/g, ' ');
  const plano = tokensFieles(texto)
    .map((t) => (t.tipo === 'comentario' || t.tipo === 'cadena' ? enBlancoTodo(t.texto) : t.texto))
    .join('');
  return lineasDe(plano).map((l) => (l.trimStart().startsWith('#') ? '' : l));
}

/** El nombre de una cabecera, sin espacios ni argumentos de plantilla. */
function nombreDe(cabecera: string): string | undefined {
  const m = NOMBRE.exec(cabecera);
  if (m?.[1] === undefined) return undefined;
  return m[1].replace(/\s*<[^<>]*>/g, '').replace(/\s+/g, '');
}

/**
 * Los elementos de primer nivel de un archivo C++, contando llaves. Un elemento
 * empieza en el primer carácter a profundidad 0 y acaba en su «;» o en la llave
 * que cierra su cuerpo (más el «;» que la siga, como en «};»). Lanza si las
 * llaves no cuadran.
 */
export function elementosDeNivelSuperior(texto: string, donde = 'archivo'): Elemento[] {
  const lineas = estructura(texto);
  const elementos: Elemento[] = [];
  let profundidad = 0;
  let abierto: { desde: number; cabecera: string; cuerpo: boolean } | undefined;
  let esperaPuntoYComa = false;
  const cerrar = (hasta: number) => {
    if (abierto === undefined) return;
    const cabecera = abierto.cabecera.replace(/\s+/g, ' ').trim();
    elementos.push({
      desde: abierto.desde,
      hasta,
      cabecera,
      cuerpo: abierto.cuerpo,
      nombre: nombreDe(cabecera),
    });
    abierto = undefined;
  };
  lineas.forEach((linea, i) => {
    for (const c of linea) {
      if (esperaPuntoYComa) {
        if (/\s/.test(c)) continue;
        esperaPuntoYComa = false;
        const ultimo = elementos.at(-1);
        if (c === ';' && ultimo !== undefined) {
          // El «;» de «};»: es del mismo elemento.
          elementos[elementos.length - 1] = { ...ultimo, hasta: i };
          continue;
        }
      }
      if (profundidad === 0) {
        if (abierto === undefined) {
          if (/\s/.test(c)) continue;
          abierto = { desde: i, cabecera: '', cuerpo: false };
        }
        if (c === ';') {
          cerrar(i);
        } else if (c === '{') {
          abierto.cuerpo = true;
          profundidad = 1;
        } else if (c === '}') {
          throw new Error(`Hoja del núcleo: ${donde}, línea ${String(i + 1)}: «}» de más.`);
        } else {
          abierto.cabecera += c;
        }
      } else if (c === '{') {
        profundidad++;
      } else if (c === '}') {
        profundidad--;
        if (profundidad === 0) {
          cerrar(i);
          esperaPuntoYComa = true;
        }
      }
    }
    if (abierto !== undefined && profundidad === 0) abierto.cabecera += ' ';
  });
  if (profundidad !== 0 || abierto !== undefined) {
    throw new Error(`Hoja del núcleo: ${donde}: llaves sin cerrar o elemento sin terminar.`);
  }
  return elementos;
}

const partesDe = (nombre: string | undefined): { dueno: string | undefined; miembro: string } => {
  const partes = (nombre ?? '').split('::');
  return { dueno: partes.length > 1 ? partes.at(-2) : undefined, miembro: partes.at(-1) ?? '' };
};

/** Une los tramos que se solapan, se tocan o solo los separan líneas en blanco. */
export function unirRangos(lineas: readonly string[], rangos: readonly Rango[]): Rango[] {
  const orden = [...rangos].sort((a, b) => a.desde - b.desde);
  const unidos: Rango[] = [];
  for (const r of orden) {
    const ultimo = unidos.at(-1);
    if (ultimo !== undefined && lineas.slice(ultimo.hasta + 1, r.desde).every(enBlanco)) {
      unidos[unidos.length - 1] = { desde: ultimo.desde, hasta: Math.max(ultimo.hasta, r.hasta) };
    } else {
      unidos.push(r);
    }
  }
  return unidos;
}

/**
 * Las líneas que se muestran de un tramo: las del texto sin comentarios, sin
 * espacios al final; las que solo eran comentario desaparecen y las líneas en
 * blanco seguidas quedan en una (ni al principio ni al final).
 */
export function lineasMostradas(
  original: readonly string[],
  limpias: readonly string[],
  r: Rango,
): string[] {
  const quedan: string[] = [];
  for (let i = r.desde; i <= r.hasta; i++) {
    const ahora = (limpias[i] ?? '').trimEnd();
    if (enBlanco(ahora)) {
      if (!enBlanco(original[i] ?? '')) continue;
      if (quedan.length === 0 || enBlanco(quedan.at(-1) ?? '')) continue;
    }
    quedan.push(ahora);
  }
  while (quedan.length > 0 && enBlanco(quedan.at(-1) ?? '')) quedan.pop();
  return quedan;
}

/** Los tramos de cada archivo y las partes de «Núcleo: …» de un núcleo. */
export interface TramosDelNucleo {
  readonly porArchivo: ReadonlyMap<string, readonly Rango[]>;
  readonly partes: readonly string[];
}

/**
 * Busca cada símbolo del núcleo en los .h de `archivos` y lo que le toca en el
 * .cpp del mismo nombre. `texto` da el contenido de un archivo de la lista.
 * Lanza si un símbolo no tiene el formato, no aparece o le falta la
 * definición. Un método de una clase que ya está entera no se repite.
 * `donde` solo sirve para los mensajes de error.
 */
export function tramosDelNucleo(
  nucleo: readonly string[],
  archivos: readonly string[],
  texto: (archivo: string) => string,
  donde: string,
): TramosDelNucleo {
  const cache = new Map<string, Elemento[]>();
  const elementos = (archivo: string): Elemento[] => {
    let lista = cache.get(archivo);
    if (lista === undefined) {
      lista = archivos.includes(archivo)
        ? elementosDeNivelSuperior(texto(archivo), `${donde}/${archivo}`)
        : [];
      cache.set(archivo, lista);
    }
    return lista;
  };
  for (const simbolo of nucleo) {
    if (!SIMBOLO.test(simbolo)) {
      throw new Error(
        `Hoja del núcleo: «${simbolo}» no es «Clase», «Clase::metodo», «funcion» ni un operador de la lista («operator<<»).`,
      );
    }
  }
  const enteras = new Set(nucleo.filter((s) => !s.includes('::')));
  const porArchivo = new Map<string, Rango[]>();
  const sumar = (archivo: string, rangos: readonly Rango[]): void => {
    const nuevos = rangos.map(({ desde, hasta }) => ({ desde, hasta }));
    porArchivo.set(archivo, [...(porArchivo.get(archivo) ?? []), ...nuevos]);
  };
  const partes: string[] = [];
  const sinDefinicion = (simbolo: string, cpp: string): Error =>
    new Error(
      archivos.includes(cpp)
        ? `Hoja del núcleo: «${simbolo}» sin definición en ${donde}/${cpp}.`
        : `Hoja del núcleo: «${simbolo}» necesita ${cpp}, que no está en ${donde}.`,
    );

  for (const simbolo of [...new Set(nucleo)]) {
    const [nombre = '', miembro] = simbolo.split('::');
    if (miembro !== undefined && enteras.has(nombre)) continue;
    let hallado = false;
    for (const h of archivos.filter((a) => a.endsWith('.h'))) {
      const cpp = h.replace(/\.h$/, '.cpp');
      const clase = elementos(h).find((e) => e.cuerpo && CLASE.exec(e.cabecera)?.[1] === nombre);
      if (clase !== undefined) {
        const suyas = (e: Elemento): boolean => {
          const { dueno, miembro: m } = partesDe(e.nombre);
          if (miembro !== undefined) return e.cuerpo && dueno === nombre && m === miembro;
          // Toda definición suya, y sus miembros estáticos («int Nodo::cuenta = 0;»).
          return dueno === nombre || (!e.cuerpo && new RegExp(`\\b${nombre}::`).test(e.cabecera));
        };
        // Una plantilla define sus métodos en el mismo .h, después de la clase
        // («template <typename T> Vector<T>::crecer() {…}»); una clase normal, en su .cpp.
        const enH = elementos(h).filter((e) => e !== clase && suyas(e));
        const definidas = elementos(cpp).filter(suyas);
        if (
          definidas.length + enH.length === 0 &&
          (miembro !== undefined || archivos.includes(cpp))
        ) {
          throw sinDefinicion(simbolo, archivos.includes(cpp) ? cpp : h);
        }
        sumar(h, [clase, ...enH]);
        sumar(cpp, definidas);
        partes.push(miembro === undefined ? `la clase ${nombre}` : `${simbolo}()`);
        hallado = true;
        break;
      }
      const declaradas = elementos(h).filter((e) => !e.cuerpo && e.nombre === nombre);
      if (declaradas.length > 0) {
        const definidas = elementos(cpp).filter((e) => e.cuerpo && e.nombre === nombre);
        if (definidas.length === 0) throw sinDefinicion(simbolo, cpp);
        sumar(h, declaradas);
        sumar(cpp, definidas);
        partes.push(`${nombre}()`);
        hallado = true;
        break;
      }
    }
    if (!hallado) throw new Error(`Hoja del núcleo: «${simbolo}» no aparece en ${donde}.`);
  }
  return { porArchivo, partes };
}

function resaltar(lineas: readonly string[]): LineaHoja[] {
  return lineasResaltadas(lineas.join('\n')).map((fragmentos) => ({
    sangria: sangriaDe(fragmentos),
    fragmentos,
  }));
}

function fragmento(archivo: string, punteros: string, r: Rango, donde: string): FragmentoHoja {
  const corchetes = aCorchetes(punteros);
  const original = lineasDe(punteros);
  const originalCorchetes = lineasDe(corchetes);
  if (originalCorchetes.length !== original.length) {
    throw new Error(`Hoja del núcleo: ${donde}/${archivo} cambia de líneas con corchetes.`);
  }
  const total = original.length;
  const rotulo =
    r.desde === 0 && r.hasta === total - 1
      ? `${archivo} · archivo entero`
      : `${archivo} · líneas ${String(r.desde + 1)}–${String(r.hasta + 1)} de ${String(total)}`;
  const aPunteros = resaltar(lineasMostradas(original, lineasDe(quitarComentarios(punteros)), r));
  const aCorch = resaltar(
    lineasMostradas(originalCorchetes, lineasDe(quitarComentarios(corchetes)), r),
  );
  const iguales =
    JSON.stringify(aPunteros.map((l) => l.fragmentos)) ===
    JSON.stringify(aCorch.map((l) => l.fragmentos));
  return {
    archivo,
    desde: r.desde + 1,
    hasta: r.hasta + 1,
    rotulo,
    vistas: iguales
      ? [{ vista: 'unica', lineas: aPunteros }]
      : [
          { vista: 'punteros', lineas: aPunteros },
          { vista: 'corchetes', lineas: aCorch },
        ],
  };
}

/** La parte de la hoja de un ejercicio, o undefined si no tiene núcleo (un ejemplo). */
export function hojaDeEjercicio(ruta: string, raiz?: string): EjercicioHoja | undefined {
  const meta = leerMeta(ruta, raiz);
  if (meta.nucleo.length === 0) return undefined;
  const textos = new Map<string, string>();
  const texto = (archivo: string): string => {
    let t = textos.get(archivo);
    if (t === undefined) {
      t = leerArchivo(ruta, archivo, raiz);
      textos.set(archivo, t);
    }
    return t;
  };
  const { porArchivo, partes } = tramosDelNucleo(meta.nucleo, meta.archivos, texto, ruta);
  const fragmentos = meta.archivos.flatMap((archivo) => {
    const rangos = porArchivo.get(archivo) ?? [];
    if (rangos.length === 0) return [];
    const limpias = lineasDe(quitarComentarios(texto(archivo)));
    return unirRangos(limpias, rangos).map((r) => fragmento(archivo, texto(archivo), r, ruta));
  });
  return { ruta, titulo: meta.titulo, nucleo: `Núcleo: ${unirConY(partes)}.`, fragmentos };
}

/** Un apartado por ejercicio con núcleo, sin repetir: por nivel y, dentro de un nivel, en el orden dado. */
export function hojaDeEjercicios(rutas: readonly string[], raiz?: string): EjercicioHoja[] {
  const ordenados = ordenarPorNivel(
    [...new Set(rutas)].map((ruta) => ({ ruta, nivel: leerMeta(ruta, raiz).nivel })),
  );
  return ordenados.flatMap(({ ruta }) => hojaDeEjercicio(ruta, raiz) ?? []);
}

/**
 * La hoja de una unidad: los ejercicios que declara en «nucleo» y sus propuestos.
 * Un propuesto sin núcleo no sale; uno declarado tiene que traerlo.
 */
export function hojaDeUnidad(
  unidad: Pick<Unidad, 'nucleo' | 'propuestos'>,
  raiz?: string,
): EjercicioHoja[] {
  const declarados = unidad.nucleo ?? [];
  for (const ruta of declarados) {
    let simbolos: readonly string[];
    try {
      simbolos = leerMeta(ruta, raiz).nucleo;
    } catch (e) {
      const motivo = e instanceof Error ? e.message : String(e);
      throw new Error(`Hoja del núcleo: ${ruta}, en «nucleo» de la unidad: ${motivo}`, {
        cause: e,
      });
    }
    if (simbolos.length === 0) {
      throw new Error(
        `Hoja del núcleo: ${ruta} está en «nucleo» y su meta.json no declara ninguno.`,
      );
    }
  }
  return hojaDeEjercicios([...declarados, ...unidad.propuestos.map((p) => p.ejercicio)], raiz);
}
