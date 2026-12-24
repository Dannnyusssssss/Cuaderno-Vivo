// Árbol de probabilidad de dos etapas (lógica pura): valida las ramas que da el
// contenido y calcula los caminos (regla del producto) y la probabilidad total de
// cada evento posterior. Lo dibuja ArbolProbabilidad.astro.

import { ErrorGrafico } from './graficos.ts';

export interface Hoja {
  readonly evento: string;
  readonly p: number;
  /** Probabilidad del camino: P(previo) · P(posterior | previo). */
  readonly camino: number;
}

export interface Rama {
  readonly evento: string;
  readonly p: number;
  readonly hojas: readonly Hoja[];
}

const COMPONENTE = 'ArbolProbabilidad';

function objeto(valor: unknown, campos: readonly string[]): Record<string, unknown> {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    throw new ErrorGrafico(COMPONENTE, 'cada rama es un objeto.');
  }
  const sobra = Object.keys(valor).find((k) => !campos.includes(k));
  if (sobra !== undefined) throw new ErrorGrafico(COMPONENTE, `campo desconocido «${sobra}».`);
  return valor as Record<string, unknown>;
}

function eventoDe(valor: unknown): string {
  if (typeof valor !== 'string' || valor.trim() === '' || valor.length > 14) {
    throw new ErrorGrafico(COMPONENTE, '«evento» lleva de 1 a 14 caracteres.');
  }
  return valor.trim();
}

function probabilidadDe(valor: unknown): number {
  if (typeof valor !== 'number' || !(valor >= 0 && valor <= 1)) {
    throw new ErrorGrafico(COMPONENTE, '«p» es un número de 0 a 1.');
  }
  return valor;
}

function sumaUno(ps: readonly number[], donde: string): void {
  if (Math.abs(ps.reduce((s, p) => s + p, 0) - 1) > 1e-9) {
    throw new ErrorGrafico(COMPONENTE, `las probabilidades de ${donde} deben sumar 1.`);
  }
}

/** De 2 a 3 ramas, cada una con los mismos 2 eventos posteriores. */
export function ramasValidas(valor: unknown): Rama[] {
  if (!Array.isArray(valor) || valor.length < 2 || valor.length > 3) {
    throw new ErrorGrafico(COMPONENTE, '«ramas» lleva 2 o 3 eventos previos.');
  }
  const ramas = valor.map((cruda: unknown) => {
    const rama = objeto(cruda, ['evento', 'p', 'hojas']);
    const evento = eventoDe(rama['evento']);
    const p = probabilidadDe(rama['p']);
    const crudas: unknown = rama['hojas'];
    if (!Array.isArray(crudas) || crudas.length !== 2) {
      throw new ErrorGrafico(COMPONENTE, 'cada rama lleva 2 «hojas».');
    }
    const hojas = crudas.map((h: unknown) => {
      const hoja = objeto(h, ['evento', 'p']);
      const q = probabilidadDe(hoja['p']);
      return { evento: eventoDe(hoja['evento']), p: q, camino: p * q };
    });
    sumaUno(
      hojas.map((h) => h.p),
      `la rama ${evento}`,
    );
    return { evento, p, hojas };
  });
  sumaUno(
    ramas.map((r) => r.p),
    'los eventos previos',
  );
  const nombres = (r: Rama) => r.hojas.map((h) => h.evento).join('\n');
  if (ramas.some((r) => nombres(r) !== nombres(ramas[0] ?? r))) {
    throw new ErrorGrafico(COMPONENTE, 'todas las ramas llevan los mismos eventos posteriores.');
  }
  for (const eventos of [ramas.map((r) => r.evento), ramas[0]?.hojas.map((h) => h.evento) ?? []]) {
    if (new Set(eventos).size !== eventos.length) {
      throw new ErrorGrafico(COMPONENTE, 'hay un evento repetido.');
    }
  }
  return ramas;
}

/** Probabilidad total de cada evento posterior: la suma de sus caminos. */
export function totales(ramas: readonly Rama[]): { evento: string; p: number }[] {
  return (ramas[0]?.hojas ?? []).map((h, i) => ({
    evento: h.evento,
    p: ramas.reduce((s, r) => s + (r.hojas[i]?.camino ?? 0), 0),
  }));
}
