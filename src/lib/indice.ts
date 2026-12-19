// Índice del cuaderno abierto: qué unidades del sílabo están publicadas y a
// dónde lleva cada una. Lógica pura (sin Astro), probada aparte.
//
// Estado de una unidad: solo «publicada» (tiene su archivo en la colección de
// unidades) o «en preparación». El progreso del lector no vive aquí.

export type EstadoUnidad = 'publicada' | 'en-preparacion';

export interface UnidadDelSilabo {
  readonly numero: string;
  readonly titulo: string;
  readonly fueraDelSilabo?: true | undefined;
  readonly subtemas: readonly { readonly numero: string; readonly titulo: string }[];
}

export interface EntradaIndice {
  readonly numero: string;
  /** Número con guion, para la URL y los id («1.1» → «1-1»). */
  readonly slug: string;
  readonly titulo: string;
  readonly fueraDelSilabo: boolean;
  readonly subtemas: readonly { readonly numero: string; readonly titulo: string }[];
  readonly estado: EstadoUnidad;
  /** Ruta interna de la unidad (relativa a la base), solo si está publicada. */
  readonly ruta?: string;
}

/** Número de unidad del sílabo: «0», «1.1». */
export const NUMERO_UNIDAD = /^(0|[1-9][0-9]?)(\.[1-9][0-9]?)?$/;
const SLUG_MATERIA = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** «1.1» → «1-1»; «0» → «0». Un número mal formado detiene el build. */
export function slugUnidad(numero: string): string {
  if (!NUMERO_UNIDAD.test(numero)) {
    throw new Error(`slugUnidad: número de unidad no válido «${numero}».`);
  }
  return numero.replace('.', '-');
}

/** Ruta interna de una unidad: «materias/estructura-de-datos/1-1/». */
export function rutaUnidad(materia: string, numero: string): string {
  if (!SLUG_MATERIA.test(materia)) {
    throw new Error(`rutaUnidad: materia no válida «${materia}».`);
  }
  return `materias/${materia}/${slugUnidad(numero)}/`;
}

/** Texto visible del estado. El índice solo muestra «En preparación»; el mapa, los dos. */
export function textoEstadoUnidad(estado: EstadoUnidad): string {
  return estado === 'publicada' ? 'Publicada' : 'En preparación';
}

/**
 * Entradas del índice en el orden del sílabo. `publicadas` son los números de
 * las unidades que tienen archivo; un número que no está en el sílabo es un
 * error (el esquema de unidades ya lo impide, aquí se comprueba otra vez).
 */
export function indiceDeMateria(
  materia: string,
  unidades: readonly UnidadDelSilabo[],
  publicadas: readonly string[],
): EntradaIndice[] {
  const delSilabo = new Set(unidades.map((u) => u.numero));
  for (const p of publicadas) {
    if (!delSilabo.has(p)) {
      throw new Error(`indiceDeMateria: la unidad publicada «${p}» no está en el sílabo.`);
    }
  }
  const hechas = new Set(publicadas);
  return unidades.map((u) => {
    const publicada = hechas.has(u.numero);
    return {
      numero: u.numero,
      slug: slugUnidad(u.numero),
      titulo: u.titulo,
      fueraDelSilabo: u.fueraDelSilabo === true,
      subtemas: u.subtemas,
      estado: publicada ? 'publicada' : 'en-preparacion',
      ...(publicada ? { ruta: rutaUnidad(materia, u.numero) } : {}),
    };
  });
}
