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

// Las listas de la 1.3 usan la variante C a propósito: ant, la vuelta de la
// circular y el nodo que se inserta antes de otros ya creados (apunta al que
// está más arriba). Las listas de partida se crean en su orden, de arriba abajo.
// La lista es exacta: cada una debe tener alguna flecha hacia arriba y ninguna
// otra puede tenerla.
const CON_VARIANTE_C = new Set([
  'lista-simple:insertar-inicio',
  'lista-simple:insertar-posicion',
  'lista-doble:insertar-final',
  'lista-doble:eliminar',
  'lista-doble:sin-ant',
  'lista-circular:insertar-final',
  'lista-circular:eliminar-inicio',
  'lista-circular:recorrer-con-null',
  // 1.4: el nodo nuevo de apilar se crea después de la cima y apunta a ella.
  'pila-dinamica:apilar',
  // 1.5: los ant de la bicola apuntan al nodo de arriba, y en la trampa de la
  // cola de prioridad el nuevo (creado al final) apunta al frente.
  'bicola:insertar-frente',
  'bicola:eliminar-fin',
  'bicola:sin-cortar-sig',
  'cola-prioridad:sin-mover-frente',
]);

type Variante = (typeof ESCENARIOS_MEMORIA)[keyof typeof ESCENARIOS_MEMORIA]['variantes'][number];

/** ¿Algún paso dibuja una flecha de un bloque del heap a otro que está más arriba? */
function tieneFlechaHaciaArriba(v: Variante): boolean {
  const datos: readonly number[] = 'datos' in v ? v.datos.porDefecto : [];
  for (const paso of generarPasos(v.construir(datos))) {
    const dirs = paso.heap.map((b) => b.dir);
    for (const b of paso.heap) {
      if (b.liberado) continue;
      for (const c of b.campos) {
        if (c.valor.tipo !== 'puntero' || c.valor.dir === null) continue;
        const destino = dirs.indexOf(c.valor.dir);
        if (destino !== -1 && destino < dirs.indexOf(b.dir)) return true;
      }
    }
  }
  return false;
}

describe('escenarios publicados', () => {
  it('dan los mismos pasos que la línea base (ninguno cambió)', () => {
    expect(huellasPublicadas()).toEqual(lineaBase);
  });

  it('no tienen flechas de Heap a Heap hacia arriba, salvo las variantes de lista que usan la C', () => {
    for (const [id, def] of Object.entries(ESCENARIOS_MEMORIA)) {
      for (const v of def.variantes) {
        const clave = `${id}:${v.id}`;
        expect(tieneFlechaHaciaArriba(v), clave).toBe(CON_VARIANTE_C.has(clave));
      }
    }
  });
});
