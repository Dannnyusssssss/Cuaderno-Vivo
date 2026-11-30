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
