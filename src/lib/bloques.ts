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

/**
 * Símbolos que una descripción en palabras no lleva (la de `Formula`, que es lo
 * único que oye el lector de pantalla): superíndices y subíndices, letras
 * griegas (Σ, Θ, Ω, φ), operadores matemáticos (≤, ≥, ≈, ∈, ∞, √, −, ≡), ⌊ ⌋ ⌈ ⌉,
 * flechas (⇒), · × ÷ ± °, los de teclado ^ / = + < > * y el guion entre
 * espacios usado como menos («n - 1»; el de «pseudo-polinomial» sí pasa).
 */
export const SIMBOLO_MATEMATICO =
  /[\u00B0\u00B1\u00B2\u00B3\u00B9\u1D2C-\u1D6A\u1D9B-\u1DBF\u2070-\u209F\u0370-\u03FF\u2200-\u22FF\u2308-\u230B\u2190-\u21FF\u00B7\u00D7\u00F7^/=+<>*]|(?<=\s)-(?=\s)/u;

/**
 * Como `textoDeProp`, y además en palabras: sin símbolos matemáticos
 * («T de n es igual a 2 T de n medios más n», no «T(n) = 2T(n/2) + n»).
 */
export function textoEnPalabras(valor: unknown, maximo: number, donde: string): string {
  const texto = textoDeProp(valor, maximo, donde);
  const simbolo = SIMBOLO_MATEMATICO.exec(texto);
  if (simbolo !== null) {
    throw new Error(
      `${donde}: va en palabras, sin símbolos matemáticos (aparece «${simbolo[0]}»). Por ejemplo: «T de n es igual a 2 T de n medios más n».`,
    );
  }
  return texto;
}
