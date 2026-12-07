// Los escenarios ya publicados (unidades 0, 1.1 y 1.2) no cambian cuando el
// motor de memoria crece (Hito 5 A: arreglo dentro de un objeto, marcadores,
// celdas fuera y desbordamiento): sus pasos dan la misma huella que antes.
// Los de la 1.3 se sumaron a la línea base al crearse (Hito 5 B2): desde ahí,
// tampoco cambian sin querer.
import { describe, expect, it } from 'vitest';
import { generarPasos } from '../src/engines/memoria.ts';
import { ESCENARIOS_MEMORIA } from '../src/engines/escenarios/index.ts';
import { huellasPublicadas } from './fixtures/huellas-escenarios.ts';
import lineaBase from './fixtures/huellas-escenarios-publicados.json';

describe('escenarios publicados', () => {
  it('dan los mismos pasos que la línea base (ninguno cambió)', () => {
    expect(huellasPublicadas()).toEqual(lineaBase);
  });

  it('no tienen flechas de Heap a Heap hacia arriba (la variante C no los toca)', () => {
    for (const [id, def] of Object.entries(ESCENARIOS_MEMORIA)) {
      // Las listas de la 1.3 usan la variante C a propósito: ant, la vuelta de la
      // circular y el nodo nuevo que apunta al que era el primero.
      if (id.startsWith('lista-')) continue;
      for (const v of def.variantes) {
        const datos: readonly number[] = 'datos' in v ? v.datos.porDefecto : [];
        for (const paso of generarPasos(v.construir(datos))) {
          const dirs = paso.heap.map((b) => b.dir);
          for (const b of paso.heap) {
            if (b.liberado) continue;
            for (const c of b.campos) {
              if (c.valor.tipo !== 'puntero' || c.valor.dir === null) continue;
              const destino = dirs.indexOf(c.valor.dir);
              const origen = dirs.indexOf(b.dir);
              expect(destino === -1 || destino >= origen, `${id}:${v.id}`).toBe(true);
            }
          }
        }
      }
    }
  });
});
