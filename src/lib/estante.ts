// Textos del estante: funciones puras.

export type EstadoCuaderno = 'abierta' | 'en-preparacion';

/** «1.er semestre», «2.º semestre»… hasta el 10.º. */
export function ordinalSemestre(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 10) {
    throw new Error(
      `ordinalSemestre: el semestre debe ser un entero entre 1 y 10 (recibido ${String(n)}).`,
    );
  }
  const sufijo = n === 1 || n === 3 ? '.er' : '.º';
  return `${String(n)}${sufijo} semestre`;
}

export function textoEstado(estado: EstadoCuaderno): string {
  return estado === 'abierta' ? 'disponible' : 'en preparación';
}

export function textoAccesibleCuaderno(m: {
  nombre: string;
  areaNombre: string;
  semestre: number;
  estado: EstadoCuaderno;
}): string {
  return `${m.nombre}. ${m.areaNombre}, ${ordinalSemestre(m.semestre)}, ${textoEstado(m.estado)}.`;
}

/**
 * Libros del estante visibles al cargar en un celular de 375 px (medido en
 * Chrome, Hito 3 A). Los demás se cargan diferidos para no competir con el LCP.
 * Criterio solo móvil: en escritorio se ven más, pero sin limitación de red
 * cargan al instante (medido a 1440 px). Mínimo 1: el libro 0 siempre es «alta».
 */
export const LIBROS_VISIBLES_AL_CARGAR = 2;

/** Prioridad de carga de la portada del libro en la posición `i` del estante. */
export function prioridadDelLibro(i: number): 'alta' | 'normal' | 'diferida' {
  if (!Number.isInteger(i) || i < 0) throw new Error(`Posición de libro inválida: ${String(i)}.`);
  if (i === 0) return 'alta';
  return i < LIBROS_VISIBLES_AL_CARGAR ? 'normal' : 'diferida';
}
