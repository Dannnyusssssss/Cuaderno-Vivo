// Comprobaciones comunes de los bloques que una unidad usa en su MDX. En MDX no
// hay comprobación de tipos: cada prop se valida con lista blanca en el build.

import { tieneCaracteresDeControl } from './esquemas-contenido.ts';

/**
 * Valor del atributo `data-esencial` de un bloque: «» si se marcó `esencial`
 * (el bloque se ve en el modo Esencial), undefined si no. Otro valor detiene el build.
 */
export function marcaEsencial(valor: unknown, componente: string): '' | undefined {
  if (valor === undefined || valor === false) return undefined;
  if (valor === true) return '';
  throw new Error(`${componente}: «esencial» va sin valor (recibido ${JSON.stringify(valor)}).`);
}

/** Texto corto obligatorio de una prop (una línea, sin caracteres de control). */
export function textoDeProp(valor: unknown, maximo: number, donde: string): string {
  if (typeof valor !== 'string') {
    throw new Error(`${donde}: debe ser un texto.`);
  }
  const limpio = valor.trim();
  if (limpio === '' || limpio.length > maximo || tieneCaracteresDeControl(limpio)) {
    throw new Error(
      `${donde}: texto vacío, de más de ${String(maximo)} caracteres o con caracteres de control.`,
    );
  }
  return limpio;
}

/** Props que el bloque no conoce: detienen el build (un nombre mal escrito no pasa en silencio). */
export function sinPropsDesconocidas(
  props: object,
  permitidas: readonly string[],
  componente: string,
): void {
  const sobran = Object.keys(props).filter((p) => !permitidas.includes(p));
  if (sobran.length > 0) {
    throw new Error(`${componente}: prop desconocida ${sobran.map((p) => `«${p}»`).join(', ')}.`);
  }
}
