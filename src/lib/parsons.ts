// Problemas de Parsons (Hito 3.3 B): se construyen en el build a partir del
// archivo real de cpp/ (lo que se ordena es lo que compila). Cada sentencia del
// cuerpo de la función es un bloque; las que pueden ir en cualquier orden deben
// ir juntas (`juntar`) o tener su orden fijado por el curso (`ordenDelCurso`),
// para que haya un solo orden válido. El desorden es determinista: el mismo en
// cada build, con y sin JavaScript. Cualquier dato incoherente detiene el build.

import { tokenizar } from './tokenizador-cpp.ts';

export const BLOQUES_MIN = 3;
export const BLOQUES_MAX = 8;
export const DISTRACTORES_MAX = 2;
/** Tope de líneas del cuerpo de la función (un Parsons es de 5 a 10 líneas). */
export const CUERPO_MAX = 30;
/** Intentos de desorden antes de rendirse (cada uno con otra semilla). */
const INTENTOS_DESORDEN = 500;

export interface DatosParsons {
  readonly ejercicio: string;
  readonly archivo: string;
  /**
   * La línea de la cabecera de la función, tal cual está en el archivo. También
   * puede ser la de un bloque de adentro (un `while … {`), si su cuerpo es el
   * que se ordena.
   */
  readonly funcion: string;
  /**
   * Si la cabecera aparece más de una vez en el archivo, cuál de ellas (desde 1).
   * Sin `vez`, debe aparecer una sola vez.
   */
  readonly vez?: number | undefined;
  readonly titulo: string;
  readonly consigna: string;
  /** Sentencias consecutivas que van en un solo bloque (por su primera línea). */
  readonly juntar?: readonly (readonly string[])[] | undefined;
  /** Pares contiguos que podrían conmutarse pero cuyo orden fija el curso. */
  readonly ordenDelCurso?:
    readonly { readonly antes: string; readonly despues: string }[] | undefined;
  readonly distractores: readonly { readonly codigo: string; readonly porque: string }[];
  /** Por qué el orden es ese (se muestra en «Ver la solución»). */
  readonly explicacion: string;
}

export interface BloqueParsons {
  /** Primera línea, recortada: nombra el bloque en los datos y en los avisos. */
  readonly nombre: string;
  /** Líneas sin la sangría del cuerpo, en las dos notaciones. */
  readonly punteros: readonly string[];
  readonly corchetes: readonly string[];
  /** Lugar en la solución (desde 0) o null si es un distractor. */
  readonly lugar: number | null;
  /** Solo los distractores: por qué no va. */
  readonly porque?: string;
}

export interface Parsons {
  readonly cabecera: { readonly punteros: string; readonly corchetes: string };
  readonly cierre: string;
  /** La solución, en orden. */
  readonly solucion: readonly BloqueParsons[];
  readonly distractores: readonly BloqueParsons[];
  /** Todos los bloques en el orden del desorden fijo. */
  readonly desorden: readonly BloqueParsons[];
}

class ErrorParsons extends Error {}

const sangria = (linea: string): number => linea.length - linea.trimStart().length;
const normalizar = (codigo: string): string => codigo.replace(/\s+/g, ' ').trim();

interface Sentencia {
  readonly nombre: string;
  readonly indices: number[];
}

/** Las sentencias del cuerpo: cada línea a la sangría del cuerpo abre una. */
function sentenciasDelCuerpo(
  lineas: readonly string[],
  datos: DatosParsons,
): {
  cabecera: number;
  cierre: number;
  base: number;
  sentencias: Sentencia[];
} {
  const falla = (motivo: string): never => {
    throw new ErrorParsons(`Parsons de ${datos.ejercicio}/${datos.archivo}: ${motivo}.`);
  };
  const buscada = datos.funcion.trim();
  const cabeceras = lineas.flatMap((l, i) => (l.trim() === buscada ? [i] : []));
  const { vez } = datos;
  if (vez === undefined) {
    if (cabeceras.length !== 1) {
      falla(
        `la cabecera «${buscada}» debe estar una sola vez en el archivo (está ${String(cabeceras.length)})`,
      );
    }
  } else {
    if (!Number.isSafeInteger(vez) || vez < 1) falla('«vez» debe ser un entero desde 1');
    if (cabeceras.length === 0) falla(`la cabecera «${buscada}» no está en el archivo`);
    if (cabeceras.length === 1) {
      falla(
        `la cabecera «${buscada}» no se repite (está ${String(cabeceras.length)}): sobra «vez»`,
      );
    }
    if (vez > cabeceras.length) {
      falla(
        `la cabecera «${buscada}» está ${String(cabeceras.length)} veces: no hay vez ${String(vez)}`,
      );
    }
  }
  const cabecera = cabeceras[(vez ?? 1) - 1] ?? 0;
  const base = sangria(lineas[cabecera] ?? '');
  if (!buscada.endsWith('{')) falla('la cabecera debe terminar en «{»');
  let cierre = -1;
  for (let i = cabecera + 1; i < lineas.length && i <= cabecera + CUERPO_MAX + 1; i++) {
    const l = lineas[i] ?? '';
    if (l.trim() === '}' && sangria(l) === base) {
      cierre = i;
      break;
    }
  }
  if (cierre === -1)
    falla(`no se encontró el cierre de la función en ${String(CUERPO_MAX)} líneas`);
  const cuerpo = base + 4;
  const sentencias: Sentencia[] = [];
  for (let i = cabecera + 1; i < cierre; i++) {
    const l = lineas[i] ?? '';
    const recortada = l.trim();
    if (recortada === '' || recortada.startsWith('//')) continue;
    if (l.includes('\t'))
      falla(`la línea ${String(i + 1)} tiene tabuladores (se sangra con espacios)`);
    if (recortada.includes('/*')) falla(`la línea ${String(i + 1)} tiene un comentario /* */`);
    const s = sangria(l);
    if (s < cuerpo) falla(`la línea ${String(i + 1)} tiene menos sangría que el cuerpo`);
    const actual = sentencias.at(-1);
    // `else` y `catch` en su propia línea siguen a su if o try; el `while` de un do, a su do.
    const continua =
      /^(?:else|catch)\b/.test(recortada) ||
      (/^while\b/.test(recortada) && actual?.nombre.startsWith('do') === true);
    const abre = s === cuerpo && !recortada.startsWith('}') && !continua;
    if (abre || actual === undefined) {
      if (!abre) falla(`la línea ${String(i + 1)} no abre una sentencia`);
      sentencias.push({ nombre: recortada, indices: [i] });
    } else {
      actual.indices.push(i);
    }
  }
  return { cabecera, cierre, base: cuerpo, sentencias };
}

// --- Dependencias entre bloques (para exigir un solo orden válido) ---

/** Palabras que cortan el flujo: el bloque no se puede mover respecto de sus vecinos. */
const CORTA_FLUJO = /\b(?:return|break|continue|throw|goto)\b/;
/** Nombres que se escriben siempre que se usan (la salida y la entrada). */
const FLUJOS = new Set(['cout', 'cin', 'cerr']);

export interface Efectos {
  readonly lee: ReadonlySet<string>;
  readonly escribe: ReadonlySet<string>;
  readonly cortaFlujo: boolean;
}

/** Un nombre (o una cadena `a.b`, `a->b`) que no empieza dentro de otro ni de un número. */
const NOMBRE = /(?<![\w.])[A-Za-z_]\w*(?:\s*(?:\.|->)\s*[A-Za-z_]\w*)*/g;
/** Operador de asignación (=, +=, <<=…), no una comparación (==, !=, <=, >=). */
const ASIGNACION = /(?<![=!<>+\-*/%&|^])(?:[+\-*/%&|^]|<<|>>)?=(?!=)/g;

/**
 * Qué nombres lee y escribe un trozo de código (análisis por nombres, sin
 * alias): `a.b` y `a->b` cuentan como un nombre; `this->x` es `x`. Escribe el
 * primer nombre a la izquierda de cada asignación (`*(p + i) = …` y `v[i] = …`
 * escriben p y v, no i; `a = b = c` escribe a y b), lo que se libera con
 * delete, lo que se incrementa, la salida y la entrada, y el objeto de una
 * llamada a método salvo los getters (`get…`). Todo lo que nombra, además, lo
 * lee. Límites conocidos: una función libre no escribe sus argumentos (ni por
 * referencia) y no se ven los alias; ante la duda el análisis da independencia,
 * así que el build pide juntar u ordenar de más, nunca de menos.
 */
export function efectosDe(codigo: string): Efectos {
  const reservadas = new Set<string>();
  let limpio = '';
  for (const t of tokenizar(codigo)) {
    if (t.tipo === 'comentario') continue;
    if (t.tipo === 'cadena') {
      limpio += '""';
      continue;
    }
    if (t.tipo === 'palabra-clave' || t.tipo === 'tipo') reservadas.add(t.texto);
    limpio += t.texto;
  }
  const lee = new Set<string>();
  const escribe = new Set<string>();
  const nombre = (crudo: string): string | null => {
    const partes = crudo.split(/\s*(?:\.|->)\s*/);
    while (partes[0] === 'this') partes.shift();
    const [primera] = partes;
    if (primera === undefined || reservadas.has(primera) || /^[A-Z]/.test(primera)) return null;
    return partes.join('.');
  };
  /** Primer nombre válido de un trozo, sin lo que va entre corchetes (índices: se leen). */
  const primerNombre = (trozo: string): string | null => {
    for (const m of trozo.replace(/\[[^\]]*\]/g, ' ').matchAll(NOMBRE)) {
      const n = nombre(m[0]);
      if (n !== null) return n;
    }
    return null;
  };
  for (const sentencia of limpio.split(/[;{}]/)) {
    let desde = 0;
    for (const a of sentencia.matchAll(ASIGNACION)) {
      const destino = primerNombre(sentencia.slice(desde, a.index));
      if (destino !== null) escribe.add(destino);
      desde = a.index + a[0].length;
    }
    for (const m of sentencia.matchAll(NOMBRE)) {
      const n = nombre(m[0]);
      if (n === null) continue;
      lee.add(n);
      const despues = sentencia.slice(m.index + m[0].length);
      const antes = sentencia.slice(0, m.index);
      if (/^\s*(?:\+\+|--)/.test(despues) || /(?:\+\+|--)\s*$/.test(antes)) escribe.add(n);
      if (/\bdelete\s*(?:\[\s*\])?\s*$/.test(antes)) escribe.add(n);
      const partes = n.split('.');
      if (FLUJOS.has(partes[0] ?? '')) escribe.add(partes[0] ?? n);
      const metodo = partes.at(-1) ?? '';
      if (partes.length > 1 && /^\s*\(/.test(despues) && !/^get[A-Z]/.test(metodo)) {
        escribe.add(partes.slice(0, -1).join('.'));
      }
    }
  }
  return { lee, escribe, cortaFlujo: CORTA_FLUJO.test(limpio) };
}

/** ¿Un nombre pisa al otro? (iguales, o uno es parte del otro: `a` y `a.b`). */
const pisa = (a: string, b: string): boolean =>
  a === b || a.startsWith(`${b}.`) || b.startsWith(`${a}.`);

const chocan = (escritos: ReadonlySet<string>, otros: ReadonlySet<string>): boolean =>
  [...escritos].some((e) => [...otros].some((o) => pisa(e, o)));

/** ¿Hay que mantener el orden entre dos bloques? */
export function dependen(a: Efectos, b: Efectos): boolean {
  return (
    a.cortaFlujo ||
    b.cortaFlujo ||
    chocan(a.escribe, new Set([...b.lee, ...b.escribe])) ||
    chocan(b.escribe, a.lee)
  );
}

// --- Desorden determinista ---

/** FNV-1a de 32 bits (semilla estable a partir del nombre del ejercicio). */
function fnv1a(texto: string): number {
  let h = 0x811c9dc5;
  for (const c of texto) {
    h ^= c.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** Generador mulberry32: números en [0, 1) a partir de una semilla. */
function generador(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Largo de la subsecuencia creciente más larga (n pequeño: O(n²)). */
export function largoCreciente(valores: readonly number[]): number {
  const largo = valores.map(() => 1);
  valores.forEach((v, i) => {
    for (let j = 0; j < i; j++) {
      if ((valores[j] ?? 0) < v) largo[i] = Math.max(largo[i] ?? 1, (largo[j] ?? 1) + 1);
    }
  });
  return Math.max(0, ...largo);
}

/**
 * ¿Está bien desordenado? Ningún bloque justo después del que lo precede en la
 * solución, el primero no abre, y como mucho la mitad ya en orden entre sí.
 */
export function bienDesordenado(lugares: readonly (number | null)[]): boolean {
  const reales = lugares.filter((l): l is number => l !== null);
  if (reales.length === 0 || lugares[0] === 0) return false;
  for (let i = 1; i < lugares.length; i++) {
    const a = lugares[i - 1];
    const b = lugares[i];
    if (a !== null && a !== undefined && b !== null && b !== undefined && b === a + 1) return false;
  }
  return largoCreciente(reales) <= Math.ceil(reales.length / 2);
}

/** Desorden fijo: Fisher–Yates con semilla; reintenta hasta que esté bien desordenado. */
export function desordenar<T extends { readonly lugar: number | null }>(
  bloques: readonly T[],
  clave: string,
): T[] {
  const base = fnv1a(clave);
  for (let intento = 0; intento < INTENTOS_DESORDEN; intento++) {
    const azar = generador(base + intento);
    const copia = [...bloques];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(azar() * (i + 1));
      const a = copia[i];
      const b = copia[j];
      if (a !== undefined && b !== undefined) {
        copia[i] = b;
        copia[j] = a;
      }
    }
    if (bienDesordenado(copia.map((b) => b.lugar))) return copia;
  }
  throw new ErrorParsons(`Parsons ${clave}: no se pudo desordenar (pocos bloques).`);
}

// --- Construcción ---

/** Distractor: una línea de C++ en ASCII visible, distinta de las del cuerpo. */
const LINEA_CODIGO = /^[\x20-\x7e]{1,80}$/;

/**
 * Construye el Parsons a partir del archivo (`punteros`) y su vista con
 * corchetes (misma cantidad de líneas). `aCorchetes` convierte los distractores.
 */
export function construirParsons(
  datos: DatosParsons,
  punteros: string,
  corchetes: string,
  aCorchetes: (codigo: string) => string,
): Parsons {
  const clave = `${datos.ejercicio}/${datos.archivo}`;
  const falla = (motivo: string): never => {
    throw new ErrorParsons(`Parsons de ${clave}: ${motivo}.`);
  };
  const lineas = punteros.split('\n');
  const lineasC = corchetes.split('\n');
  if (lineas.length !== lineasC.length) falla('las dos notaciones no tienen las mismas líneas');
  const { cabecera, cierre, base, sentencias } = sentenciasDelCuerpo(lineas, datos);

  // Juntar sentencias consecutivas.
  const grupos: Sentencia[] = [...sentencias];
  for (const grupo of datos.juntar ?? []) {
    const posiciones = grupo.map((n) => grupos.findIndex((s) => s.nombre === n.trim()));
    if (posiciones.some((p) => p === -1))
      falla(`juntar: «${grupo.join(' / ')}» no son sentencias del cuerpo`);
    const [primera = 0] = posiciones;
    if (posiciones.some((p, i) => p !== primera + i)) {
      falla(`juntar: «${grupo.join(' / ')}» no son consecutivas y en ese orden`);
    }
    const unidas: Sentencia = {
      nombre: grupos[primera]?.nombre ?? '',
      indices: grupos.slice(primera, primera + grupo.length).flatMap((s) => s.indices),
    };
    grupos.splice(primera, grupo.length, unidas);
  }
  const nombres = grupos.map((g) => g.nombre);
  if (new Set(nombres).size !== nombres.length) falla('dos bloques empiezan con la misma línea');
  if (grupos.length < BLOQUES_MIN || grupos.length > BLOQUES_MAX) {
    falla(
      `debe haber de ${String(BLOQUES_MIN)} a ${String(BLOQUES_MAX)} bloques (hay ${String(grupos.length)})`,
    );
  }

  const quitar = (l: string): string => l.slice(Math.min(base, sangria(l)));
  const solucion: BloqueParsons[] = grupos.map((g, lugar) => ({
    nombre: g.nombre,
    punteros: g.indices.map((i) => quitar(lineas[i] ?? '')),
    corchetes: g.indices.map((i) => quitar(lineasC[i] ?? '')),
    lugar,
  }));

  // Un solo orden válido: cada par contiguo depende, va junto o lo fija el curso.
  const efectos = solucion.map((b) => efectosDe(b.punteros.join('\n')));
  const fijados = new Set(
    (datos.ordenDelCurso ?? []).map((p) => `${p.antes.trim()}\n${p.despues.trim()}`),
  );
  const usados = new Set<string>();
  for (let i = 1; i < solucion.length; i++) {
    const a = efectos[i - 1];
    const b = efectos[i];
    const par = `${solucion[i - 1]?.nombre ?? ''}\n${solucion[i]?.nombre ?? ''}`;
    if (a === undefined || b === undefined || dependen(a, b)) continue;
    if (!fijados.has(par)) {
      falla(
        `«${solucion[i - 1]?.nombre ?? ''}» y «${solucion[i]?.nombre ?? ''}» podrían ir en cualquier orden: júntalas (juntar) o fija su orden (ordenDelCurso) y explícalo`,
      );
    }
    usados.add(par);
  }
  for (const par of fijados) {
    if (!usados.has(par)) {
      falla(
        `ordenDelCurso: «${par.replace('\n', '» → «')}» no es un par contiguo que se pueda conmutar`,
      );
    }
  }

  // Distractores: líneas que no están en el cuerpo.
  const enCuerpo = new Set(solucion.flatMap((b) => b.punteros.map(normalizar)));
  if (datos.distractores.length < 1 || datos.distractores.length > DISTRACTORES_MAX) {
    falla(`debe haber de 1 a ${String(DISTRACTORES_MAX)} distractores`);
  }
  const distractores: BloqueParsons[] = datos.distractores.map((d) => {
    const codigo = d.codigo.trim();
    if (!LINEA_CODIGO.test(codigo))
      falla(`distractor «${codigo}»: una línea de código ASCII de hasta 80 caracteres`);
    if (enCuerpo.has(normalizar(codigo)))
      falla(`distractor «${codigo}»: esa línea sí está en el código`);
    return {
      nombre: codigo,
      punteros: [codigo],
      corchetes: [aCorchetes(codigo)],
      lugar: null,
      porque: d.porque,
    };
  });
  if (
    new Set([...nombres, ...distractores.map((d) => d.nombre)]).size !==
    nombres.length + distractores.length
  ) {
    falla('un distractor repite otro bloque');
  }

  const cabeceraP = (lineas[cabecera] ?? '').trim();
  return {
    cabecera: { punteros: cabeceraP, corchetes: (lineasC[cabecera] ?? '').trim() },
    cierre: (lineas[cierre] ?? '').trim(),
    solucion,
    distractores,
    desorden: desordenar(
      [...solucion, ...distractores],
      // Sin «vez», la semilla de siempre (no cambia el orden de los Parsons publicados).
      `${clave}/${datos.funcion.trim()}${datos.vez === undefined ? '' : `#${String(datos.vez)}`}`,
    ),
  };
}
