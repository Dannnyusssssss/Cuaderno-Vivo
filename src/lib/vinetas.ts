// Viñetas de «La idea» con encabezado: «Idea central: cada variable…» se pinta
// con «Idea central:» en negrita para escanear la lista. Lógica pura, probada
// aparte; el texto no cambia, solo se parte.

/** Largo máximo del encabezado: más largo ya es una frase, no un rótulo. */
export const MAX_ENCABEZADO = 40;

export interface Vineta {
  /** El rótulo sin los dos puntos, o null si la viñeta no empieza con uno. */
  readonly encabezado: string | null;
  /** El resto del texto (la viñeta entera si no hay encabezado). */
  readonly resto: string;
}

/**
 * Parte la viñeta en el primer «: » si lo que va antes parece un rótulo: no
 * vacío, de hasta MAX_ENCABEZADO caracteres y sin «.», «;» ni «:» (sería una
 * frase). Si no, la viñeta va entera, sin negrita.
 */
export function partirVineta(linea: string): Vineta {
  const i = linea.indexOf(': ');
  if (i <= 0) return { encabezado: null, resto: linea };
  const encabezado = linea.slice(0, i).trim();
  const resto = linea.slice(i + 2).trim();
  if (
    encabezado.length === 0 ||
    encabezado.length > MAX_ENCABEZADO ||
    /[.;:]/.test(encabezado) ||
    resto.length === 0
  ) {
    return { encabezado: null, resto: linea };
  }
  return { encabezado, resto };
}
