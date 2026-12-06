// Heap condicional con «Tus datos» (Hito 3.5 C): el build decide si pinta la zona
// del heap con los datos de ejemplo y la isla vuelve a decidir con los pasos que
// genera. Si unos datos válidos cambiaran esa decisión, la zona aparecería o
// desaparecería al pulsar «Usar mis datos». Aquí se fija que no pasa: con los
// valores extremos y alternados, cada variante usa el heap igual que con los de
// ejemplo.

import { describe, expect, it } from 'vitest';
import { generarPasos } from '../src/engines/memoria.ts';
import {
  ESCENARIOS_MEMORIA,
  type DatosVariante,
  type DefinicionEscenario,
  type Variante,
} from '../src/engines/escenarios/index.ts';

interface ConDatos {
  readonly id: string;
  readonly variante: Variante;
  readonly datos: DatosVariante;
}

const definiciones: readonly (readonly [string, DefinicionEscenario])[] =
  Object.entries(ESCENARIOS_MEMORIA);

const variantesConDatos: ConDatos[] = definiciones.flatMap(([id, e]) =>
  e.variantes.flatMap((variante): ConDatos[] =>
    variante.datos === undefined
      ? []
      : [{ id: `${id} · ${variante.id}`, variante, datos: variante.datos }],
  ),
);

const usaHeap = (variante: Variante, datos: readonly number[]): boolean =>
  generarPasos(variante.construir(datos)).some((p) => p.heap.length > 0);

describe('heap condicional con «Tus datos»', () => {
  it('hay variantes con datos que revisar', () => {
    expect(variantesConDatos.length).toBeGreaterThan(0);
  });

  it.each(variantesConDatos.map((x) => [x.id, x] as const))('%s', (_id, { variante, datos }) => {
    const ejemplo = usaHeap(variante, datos.porDefecto);
    const n = datos.cantidad;
    // El 0, solo si está en el rango de la variante (en Fraccion sería un denominador 0).
    // Con un rango por valor (potencia: base y exponente), cada uno el suyo.
    const rango = (i: number) => datos.porValor?.[i] ?? datos;
    const cero = (i: number) => Math.min(Math.max(0, rango(i).min), rango(i).max);
    const juegos: number[][] = [
      Array.from({ length: n }, (_, i) => rango(i).min),
      Array.from({ length: n }, (_, i) => rango(i).max),
      Array.from({ length: n }, (_, i) => cero(i)),
      Array.from({ length: n }, (_, i) => (i % 2 === 0 ? rango(i).min : rango(i).max)),
      Array.from({ length: n }, (_, i) => (i % 2 === 0 ? rango(i).max : rango(i).min)),
    ];
    for (const juego of juegos) {
      expect(usaHeap(variante, juego), juego.join(', ')).toBe(ejemplo);
    }
  });
});
