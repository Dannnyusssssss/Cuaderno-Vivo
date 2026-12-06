// «Tus datos» del simulador de memoria: el rótulo con los límites visibles y la
// validación del texto escrito. Una variante da un rango para todos los valores
// o, con `porValor`, un nombre y un rango por valor (potencia: base y
// exponente). Lógica pura: la usan el componente (build) y la isla.

import type { DatosVariante } from '../engines/escenarios/index.ts';
import {
  MAX_ABSOLUTO_LISTA,
  error,
  ok,
  validarListaEnteros,
  type Resultado,
} from './validation.ts';

type PorValor = NonNullable<DatosVariante['porValor']>;

/** «base de -5 a 5 y exponente de 0 a 8». */
function enumerar(partes: readonly string[]): string {
  if (partes.length <= 1) return partes.join('');
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
}

/** «n de 0 a 8» o «base de -5 a 5 y exponente de 0 a 8». */
const rangos = (porValor: PorValor): string =>
  enumerar(porValor.map((v) => `${v.nombre} de ${String(v.min)} a ${String(v.max)}`));

/** Rótulo del campo: «Tus datos: 5 enteros de -999 a 999» o «Tus datos: n de 0 a 8». */
export function rotuloTusDatos(datos: DatosVariante): string {
  if (datos.porValor !== undefined) return `Tus datos: ${rangos(datos.porValor)}`;
  const enteros = datos.cantidad === 1 ? 'un entero' : `${String(datos.cantidad)} enteros`;
  return `Tus datos: ${enteros} de ${String(datos.min)} a ${String(datos.max)}`;
}

/**
 * ¿La definición es coherente? Rango general válido, valores por defecto dentro
 * y, si los hay, un rango por valor dentro del general y con un nombre corto de
 * identificador. Lanza: es un dato del repo.
 */
export function comprobarDatosVariante(datos: DatosVariante, donde: string): void {
  const falla = (motivo: string): never => {
    throw new Error(`${donde}: «tus datos» ${motivo}.`);
  };
  if (!Number.isSafeInteger(datos.cantidad) || datos.cantidad < 1) falla('sin cantidad válida');
  if (datos.porDefecto.length !== datos.cantidad) falla('con otra cantidad por defecto');
  if (
    !Number.isSafeInteger(datos.min) ||
    !Number.isSafeInteger(datos.max) ||
    datos.min > datos.max
  ) {
    falla('con un rango general inválido');
  }
  if (datos.porDefecto.some((d) => !Number.isSafeInteger(d) || d < datos.min || d > datos.max)) {
    falla('con un valor por defecto fuera de rango');
  }
  if (datos.porValor === undefined) return;
  if (datos.porValor.length !== datos.cantidad) falla('con un rango de menos o de más');
  datos.porValor.forEach((v, i) => {
    if (!/^[a-z][A-Za-z0-9]{0,15}$/.test(v.nombre)) falla(`con un nombre inválido (${v.nombre})`);
    if (!Number.isSafeInteger(v.min) || !Number.isSafeInteger(v.max) || v.min > v.max) {
      falla(`con un rango inválido para ${v.nombre}`);
    }
    if (v.min < datos.min || v.max > datos.max) falla(`con ${v.nombre} fuera del rango general`);
    const d = datos.porDefecto[i];
    if (d === undefined || d < v.min || d > v.max) {
      falla(`con ${v.nombre} por defecto fuera de rango`);
    }
  });
}

/** Valida el texto escrito: la lista de enteros y, si los hay, el rango de cada valor. */
export function validarTusDatos(entrada: unknown, datos: DatosVariante): Resultado<number[]> {
  const porValor = datos.porValor;
  // Si ningún valor admite negativos, el signo menos se rechaza aquí, nombrando el
  // rango de cada valor (validarListaEnteros nombraría el de la forma).
  if (
    porValor !== undefined &&
    datos.min >= 0 &&
    typeof entrada === 'string' &&
    entrada.includes('-')
  ) {
    return error(`Sin signo menos: ${rangos(porValor)}.`);
  }
  // Con un rango por valor, la lista solo comprueba la forma (enteros de hasta
  // MAX_ABSOLUTO_LISTA) y el rango de cada uno se revisa después, con su nombre.
  const lista = validarListaEnteros(entrada, {
    min: porValor === undefined ? datos.min : datos.min < 0 ? -MAX_ABSOLUTO_LISTA : 0,
    max: porValor === undefined ? datos.max : MAX_ABSOLUTO_LISTA,
    maxCantidad: datos.cantidad,
    minCantidad: datos.cantidad,
  });
  if (!lista.ok || porValor === undefined) return lista;
  for (const [i, v] of porValor.entries()) {
    const valor = lista.valor[i];
    // minCantidad ya exige un valor por rango: si falta, es un error de lógica.
    if (valor === undefined) throw new Error('tus-datos: la lista no trae un valor por rango.');
    if (valor < v.min || valor > v.max) {
      return error(
        `${v.nombre} va de ${String(v.min)} a ${String(v.max)}; escribiste ${String(valor)}.`,
      );
    }
  }
  return ok(lista.valor);
}
