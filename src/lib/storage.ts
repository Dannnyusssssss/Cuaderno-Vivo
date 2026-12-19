// Único acceso a localStorage. Claves `cuaderno:v<N>:<nombre>`, siempre
// validadas al leer: otros sitios del mismo origen pueden escribirlas. Tolera
// almacenamiento ausente o bloqueado, valores corruptos o enormes y cuota llena.
// Nunca guarda datos personales ni texto libre.

import { SITE } from '../config/site.ts';
import type { Validador } from './validation.ts';

/** Lo mínimo de la API Storage que se usa (permite probar con un doble). */
export interface Almacen {
  readonly length: number;
  key(indice: number): string | null;
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
  removeItem(clave: string): void;
}

export interface DefinicionClave<T> {
  /** Nombre sin prefijo ni versión: minúsculas, dígitos, guiones y «:». */
  readonly nombre: string;
  /** Versión actual del formato (entero ≥ 1). */
  readonly version: number;
  readonly validar: Validador<T>;
  readonly porDefecto: T;
  /**
   * Migraciones desde versiones anteriores: `migrar[n]` convierte un valor de la
   * versión n en uno de la versión n + 1. Sin migración, el valor viejo se descarta.
   */
  readonly migrar?: Readonly<Record<number, (anterior: unknown) => unknown>>;
}

const PREFIJO = `${SITE.storagePrefix}:`;
/** Tope de tamaño por valor guardado (caracteres del JSON). */
export const MAX_CARACTERES_VALOR = 16_384;
const NOMBRE_VALIDO = /^[a-z0-9]+(?:-[a-z0-9]+)*(?::[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
/** Se escribe y se borra al instante para saber si se puede guardar; Privacidad la nombra. */
export const CLAVE_PRUEBA = `${PREFIJO}prueba`;

function comprobarDefinicion<T>(def: DefinicionClave<T>): void {
  if (!NOMBRE_VALIDO.test(def.nombre) || !Number.isSafeInteger(def.version) || def.version < 1) {
    throw new Error(`Definición de clave inválida: ${def.nombre}`);
  }
}

/** Clave completa: `cuaderno:v<versión>:<nombre>`. */
export function claveCompleta<T>(def: DefinicionClave<T>, version = def.version): string {
  comprobarDefinicion(def);
  return `${PREFIJO}v${String(version)}:${def.nombre}`;
}

function esCuotaLlena(e: unknown): boolean {
  return (
    e instanceof DOMException &&
    (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  );
}

let almacenPorDefecto: Almacen | null | undefined;

/**
 * localStorage si existe y se puede usar; si no, null (modo privado, bloqueado,
 * sin soporte). Con la cuota llena se devuelve igual: se puede leer, y
 * `escribir` informa el fallo. Sin argumento, el resultado se recuerda.
 */
export function obtenerAlmacen(global?: { readonly localStorage?: Almacen }): Almacen | null {
  if (global === undefined && almacenPorDefecto !== undefined) {
    return almacenPorDefecto;
  }
  let resultado: Almacen | null;
  try {
    // En Node y en navegadores sin soporte, localStorage no existe aunque el tipo lo declare.
    const almacen: Almacen | undefined = (global ?? globalThis).localStorage;
    if (almacen === undefined) {
      resultado = null;
    } else {
      try {
        almacen.setItem(CLAVE_PRUEBA, '1');
        almacen.removeItem(CLAVE_PRUEBA);
        resultado = almacen;
      } catch (e) {
        resultado = esCuotaLlena(e) ? almacen : null;
      }
    }
  } catch {
    resultado = null;
  }
  if (global === undefined) {
    almacenPorDefecto = resultado;
  }
  return resultado;
}

/**
 * ¿El aviso `storage` de otra pestaña es de localStorage? (sessionStorage también
 * lo dispara). Las islas lo preguntan aquí para no tocar localStorage fuera de
 * este archivo.
 */
export function esDeLocalStorage(area: unknown): boolean {
  try {
    return area !== null && area === globalThis.localStorage;
  } catch {
    return false;
  }
}

type Lectura =
  | { readonly estado: 'ausente' }
  | { readonly estado: 'danado' }
  | { readonly estado: 'ok'; readonly valor: unknown };

function leerCrudo(almacen: Almacen, clave: string): Lectura {
  let texto: string | null;
  try {
    texto = almacen.getItem(clave);
  } catch {
    return { estado: 'ausente' };
  }
  if (texto === null) {
    return { estado: 'ausente' };
  }
  if (texto.length > MAX_CARACTERES_VALOR) {
    return { estado: 'danado' };
  }
  try {
    return { estado: 'ok', valor: JSON.parse(texto) as unknown };
  } catch {
    return { estado: 'danado' };
  }
}

function borrarSinFallar(almacen: Almacen, clave: string): void {
  try {
    almacen.removeItem(clave);
  } catch {
    // Sin permiso para borrar: no hay nada más que hacer.
  }
}

/** Lleva un valor de la versión `desde` a la actual; undefined si no se puede. */
function migrarValor<T>(def: DefinicionClave<T>, valor: unknown, desde: number): T | undefined {
  let actual = valor;
  for (let v = desde; v < def.version; v++) {
    const paso = def.migrar?.[v];
    if (paso === undefined) {
      return undefined;
    }
    try {
      actual = paso(actual);
    } catch {
      return undefined;
    }
  }
  const resultado = def.validar(actual);
  return resultado.ok ? resultado.valor : undefined;
}

/**
 * Busca la versión anterior más reciente que se pueda migrar. Si la versión
 * nueva se guarda bien, borra todas las anteriores; si no, las conserva.
 */
function migrarDesdeAnteriores<T>(almacen: Almacen, def: DefinicionClave<T>): T | undefined {
  for (let version = def.version - 1; version >= 1; version--) {
    const lectura = leerCrudo(almacen, claveCompleta(def, version));
    if (lectura.estado !== 'ok') {
      continue;
    }
    const migrado = migrarValor(def, lectura.valor, version);
    if (migrado === undefined) {
      continue;
    }
    if (escribir(def, migrado, almacen)) {
      for (let v = 1; v < def.version; v++) {
        borrarSinFallar(almacen, claveCompleta(def, v));
      }
    }
    return migrado;
  }
  return undefined;
}

/** Lee y valida un valor; ante cualquier problema devuelve el valor por defecto. */
export function leer<T>(def: DefinicionClave<T>, almacen: Almacen | null = obtenerAlmacen()): T {
  const clave = claveCompleta(def);
  if (almacen === null) {
    return def.porDefecto;
  }
  const lectura = leerCrudo(almacen, clave);
  if (lectura.estado === 'ok') {
    const resultado = def.validar(lectura.valor);
    if (resultado.ok) {
      return resultado.valor;
    }
  }
  if (lectura.estado !== 'ausente') {
    // Dañado o inválido: se borra para no volver a leerlo.
    borrarSinFallar(almacen, clave);
  }
  return migrarDesdeAnteriores(almacen, def) ?? def.porDefecto;
}

/** Valida y guarda. Devuelve false si no se pudo (inválido, enorme, cuota llena, sin almacén). */
export function escribir<T>(
  def: DefinicionClave<T>,
  valor: T,
  almacen: Almacen | null = obtenerAlmacen(),
): boolean {
  const clave = claveCompleta(def);
  if (almacen === null || !def.validar(valor).ok) {
    return false;
  }
  const texto = JSON.stringify(valor);
  if (texto.length > MAX_CARACTERES_VALOR) {
    return false;
  }
  try {
    almacen.setItem(clave, texto);
    return true;
  } catch {
    return false;
  }
}

/** Cuántas claves del sitio hay guardadas; null si no se puede saber. */
export function contarPropias(almacen: Almacen | null = obtenerAlmacen()): number | null {
  if (almacen === null) {
    return null;
  }
  try {
    let cuenta = 0;
    for (let i = 0; i < almacen.length; i++) {
      if (almacen.key(i)?.startsWith(PREFIJO) === true) {
        cuenta++;
      }
    }
    return cuenta;
  } catch {
    return null;
  }
}

/** Borra solo las claves del sitio (prefijo `cuaderno:`); nunca las de otros sitios. */
export function borrarTodo(almacen: Almacen | null = obtenerAlmacen()): number {
  if (almacen === null) {
    return 0;
  }
  const propias: string[] = [];
  try {
    for (let i = 0; i < almacen.length; i++) {
      const clave = almacen.key(i);
      if (clave?.startsWith(PREFIJO)) {
        propias.push(clave);
      }
    }
  } catch {
    return 0;
  }
  for (const clave of propias) {
    borrarSinFallar(almacen, clave);
  }
  return propias.length;
}
