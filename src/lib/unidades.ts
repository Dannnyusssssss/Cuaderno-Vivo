// Listas de unidades publicadas: funciones puras (sin Astro), probadas aparte.

export interface UnidadResumida {
  readonly id: string;
  readonly materia: string;
  readonly titulo: string;
  /** Fecha de la última revisión. */
  readonly revisado: Date;
}

/**
 * Las `cantidad` unidades revisadas más recientemente (la fecha más nueva
 * primero; a igual fecha, por título y luego por id, para un orden estable).
 */
export function ultimasUnidades<T extends UnidadResumida>(
  unidades: readonly T[],
  cantidad = 3,
): T[] {
  if (!Number.isInteger(cantidad) || cantidad < 0) {
    throw new Error(`ultimasUnidades: cantidad no válida (${String(cantidad)}).`);
  }
  return [...unidades]
    .sort(
      (a, b) =>
        b.revisado.getTime() - a.revisado.getTime() ||
        a.titulo.localeCompare(b.titulo, 'es') ||
        a.id.localeCompare(b.id),
    )
    .slice(0, cantidad);
}
