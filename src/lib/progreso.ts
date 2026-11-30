// Progreso de una materia: cuántas unidades del sílabo están publicadas.
// Lógica pura. La unidad 0 y las demás marcadas fuera del sílabo no cuentan.

export interface MateriaProgreso {
  readonly estado: 'abierta' | 'en-preparacion';
  readonly unidades: readonly {
    readonly numero: string;
    readonly fueraDelSilabo?: true | undefined;
  }[];
}

export interface Progreso {
  publicadas: number;
  total: number;
  /** Entero entre 0 y 100, redondeado hacia abajo. */
  porcentaje: number;
}

/** Devuelve null si la materia está en preparación o no tiene unidades del sílabo. */
export function progresoMateria(
  materia: MateriaProgreso,
  publicadas: readonly { readonly unidad: string }[],
): Progreso | null {
  if (materia.estado === 'en-preparacion') return null;
  const silabo = new Set(
    materia.unidades.filter((u) => u.fueraDelSilabo !== true).map((u) => u.numero),
  );
  if (silabo.size === 0) return null;
  const hechas = new Set<string>();
  for (const p of publicadas) if (silabo.has(p.unidad)) hechas.add(p.unidad);
  const porcentaje = Math.max(0, Math.min(100, Math.floor((hechas.size / silabo.size) * 100)));
  return { publicadas: hechas.size, total: silabo.size, porcentaje };
}
