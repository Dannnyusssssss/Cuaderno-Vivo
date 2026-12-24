// Unidades publicadas de todas las colecciones (C++ y Estadística) en registros
// mínimos: lo que necesitan la ficha, el índice del cuaderno, el menú y la
// portada. Lógica pura (sin Astro), probada aparte; la lectura de las
// colecciones está en src/lib/unidades-publicadas.ts.

export interface UnidadPublicada {
  /** Id estable (para ordenar a igual fecha). Los de Estadística llevan «estadistica/». */
  readonly id: string;
  readonly materia: string;
  /** Número de la unidad en el sílabo («1.1»). */
  readonly unidad: string;
  readonly titulo: string;
  readonly revisado: Date;
}

/**
 * Une las unidades de C++ (en su orden, primero) y las de Estadística. Las de C++
 * quedan exactamente como estaban; una misma unidad (materia y número) en dos
 * colecciones, o un id repetido, detiene el build.
 */
export function unirUnidades(
  cpp: readonly UnidadPublicada[],
  estadistica: readonly UnidadPublicada[],
): UnidadPublicada[] {
  const todas = [...cpp, ...estadistica];
  const claves = new Set<string>();
  const ids = new Set<string>();
  for (const u of todas) {
    const clave = `${u.materia} ${u.unidad}`;
    if (claves.has(clave)) {
      throw new Error(`unirUnidades: la unidad ${u.unidad} de ${u.materia} está dos veces.`);
    }
    if (ids.has(u.id)) throw new Error(`unirUnidades: id repetido «${u.id}».`);
    claves.add(clave);
    ids.add(u.id);
  }
  for (const u of estadistica) {
    if (u.materia !== 'estadistica' || !u.id.startsWith('estadistica/')) {
      throw new Error(`unirUnidades: «${u.id}» no es una unidad de Estadística.`);
    }
  }
  return todas;
}
