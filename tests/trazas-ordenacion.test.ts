// Trazas a mano de la 2.1 (src/engines/trazas/ordenacion.ts): la respuesta sale
// de los motores de ordenación y la línea, del mapa de Ordenamiento.cpp. Aquí se
// fijan las respuestas de las dos trazas publicadas (cuentas a mano en los
// comentarios) y se prueba que una definición rota detiene el build.

import { describe, expect, it } from 'vitest';
import { prepararTraza, TRAZAS } from '../src/engines/trazas/index.ts';
import {
  pasoTrasLinea,
  prepararDefinicionOrdenacion,
  type DefinicionTrazaOrdenacion,
} from '../src/engines/trazas/ordenacion.ts';
import { pasosCubetas } from '../src/engines/cubetas.ts';
import { pasosBarras } from '../src/engines/ordenacion.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { lineasDeOrdenamiento } from '../src/lib/lineas-ordenamiento.ts';

const CPP = leerArchivo(
  'estructura-de-datos/2-1-ordenacion-interna/ordenamiento',
  'Ordenamiento.cpp',
).split('\n');

describe('trazas de ordenación', () => {
  it('pasoTrasLinea: la última de la racha de esa vez', () => {
    const pasos = [5, 6, 6, 7, 6, 8].map((numero, k) => ({ numero, k }));
    expect(pasoTrasLinea(pasos, 6)?.k).toBe(2);
    expect(pasoTrasLinea(pasos, 6, 2)?.k).toBe(4);
    expect(pasoTrasLinea(pasos, 6, 3)).toBeUndefined();
    expect(pasoTrasLinea(pasos, 9)).toBeUndefined();
  });

  it('burbuja-pasadas: el arreglo al empezar las pasadas 2 y 3', () => {
    const t = prepararTraza('burbuja-pasadas');
    // El código es el método entero: de la cabecera al cierre.
    expect(t.codigo).toMatchObject({ archivo: 'Ordenamiento.cpp', desde: 14, hasta: 26 });
    expect(CPP[16]).toContain('cambio = false;');
    // 5 3 8 1 9 2 → pasada 1: 3 5 1 8 2 9 → pasada 2: 3 1 5 2 8 9.
    expect(t.preguntas.map((p) => p.esperada)).toEqual(['3 5 1 8 2 9', '3 1 5 2 8 9']);
    expect(t.preguntas[0]?.texto).toMatch(/^Después de la línea 17 \(la vez 2\): ¿cómo queda/);
    expect(t.preguntas.every((p) => !p.cadena && !p.expresion)).toBe(true);
  });

  it('radix-pasadas: unidades, decenas y el exp que termina', () => {
    const t = prepararTraza('radix-pasadas');
    expect(t.codigo).toMatchObject({ archivo: 'Ordenamiento.cpp', desde: 78, hasta: 99 });
    expect(CPP[84]).toContain('for (int exp = 1; mayor / exp > 0; exp *= 10) {');
    expect(t.preguntas.map((p) => p.esperada)).toEqual([
      '170 90 802 2 24 45 75 66',
      '802 2 24 45 66 170 75 90',
      '1000',
    ]);
    expect(t.preguntas[2]?.texto).toContain('¿cuánto vale exp?');
  });

  it('cada traza de ordenación se prepara y sus errores típicos no son la respuesta', () => {
    const deOrdenacion = Object.entries(TRAZAS).filter(([, d]) => 'algoritmo' in d);
    expect(deOrdenacion.map(([id]) => id)).toEqual(['burbuja-pasadas', 'radix-pasadas']);
    for (const [id] of deOrdenacion) {
      const t = prepararTraza(id as keyof typeof TRAZAS);
      for (const p of t.preguntas) {
        expect(Object.keys(p.errores)).not.toContain(p.esperada);
      }
    }
  });

  it('una definición rota detiene el build con su motivo', () => {
    const base = TRAZAS['burbuja-pasadas'] as DefinicionTrazaOrdenacion;
    const pregunta = base.preguntas[0];
    if (pregunta === undefined) throw new Error('falta la pregunta');
    const con = (cambios: Partial<DefinicionTrazaOrdenacion>) => () =>
      prepararDefinicionOrdenacion({ ...base, ...cambios }, 'rota');
    expect(con({ titulo: ' ' })).toThrow(/no tiene título/);
    expect(con({ preguntas: [] })).toThrow(/no tiene preguntas/);
    expect(con({ preguntas: [{ ...pregunta, despuesDeLinea: 5 }] })).toThrow(
      /línea 5 no está en burbuja/,
    );
    expect(con({ preguntas: [{ ...pregunta, vez: 40 }] })).toThrow(/no se ejecuta esa vez/);
    expect(con({ preguntas: [{ ...pregunta, pista: '' }] })).toThrow(/no tiene pista/);
    for (const vez of [0, 1.5, -1]) {
      expect(con({ preguntas: [{ ...pregunta, vez }] })).toThrow(/«vez» debe ser un entero/);
    }
    expect(
      con({
        preguntas: [
          {
            ...pregunta,
            errores: [
              { respuesta: '1 2 3', significa: 'a' },
              { respuesta: '1, 2, 3', significa: 'b' },
            ],
          },
        ],
      }),
    ).toThrow(/dicen lo mismo/);
    expect(
      con({ preguntas: [{ ...pregunta, consulta: { tipo: 'valor', variable: 'nada' } }] }),
    ).toThrow(/«nada» no existe/);
    expect(
      con({ preguntas: [{ ...pregunta, consulta: { tipo: 'valor', variable: 'cambio' } }] }),
    ).toThrow(/no es un número/);
    expect(
      con({
        preguntas: [{ ...pregunta, errores: [{ respuesta: '3 5 1 8 2 9', significa: 'x' }] }],
      }),
    ).toThrow(/error típico es la respuesta correcta/);
    // La entrada pasa por el borde del motor: fuera de los topes, el build se detiene.
    expect(con({ entrada: [100] })).toThrow();
    expect(con({ entrada: [] })).toThrow();
  });
  it('los errores típicos dicen la verdad: cada respuesta equivocada sale de un motor', () => {
    const errores = (id: 'burbuja-pasadas' | 'radix-pasadas', k: number) =>
      TRAZAS[id].preguntas[k]?.errores.map((e) => e.respuesta) ?? [];
    const numero = (alg: 'burbuja' | 'radix', nombre: string) =>
      lineasDeOrdenamiento(alg).find((l) => l.nombre === nombre)?.numero;
    expect(numero('burbuja', 'reset')).toBe(17);
    expect(numero('radix', 'exp')).toBe(85);
    // «Solo el primer par»: 5 y 3 cambiados, nada más.
    expect(errores('burbuja-pasadas', 0)[0]).toBe('3 5 8 1 9 2');
    // «Eso es intercambio»: el arreglo al terminar la vuelta de i = 0.
    const inter = pasosBarras('intercambio', [5, 3, 8, 1, 9, 2]);
    const finVuelta0 = inter.filter((p) => p.linea === 'fori')[1];
    expect(errores('burbuja-pasadas', 0)[1]).toBe(finVuelta0?.arreglo.join(' '));
    // «El arreglo tras la pasada 3»: al empezar la pasada 4 (vez 4 de la línea 17).
    const burb = pasosBarras('burbuja', [5, 3, 8, 1, 9, 2]).filter((p) => p.linea === 'reset');
    expect(errores('burbuja-pasadas', 1)[0]).toBe(burb[3]?.arreglo.join(' '));
    // Radix: las cubetas de las unidades sacadas como pilas, y el final.
    const entrada = [170, 45, 75, 90, 802, 24, 2, 66];
    const cubetas: number[][] = Array.from({ length: 10 }, () => []);
    for (const x of entrada) cubetas[x % 10]?.push(x);
    expect(errores('radix-pasadas', 0)[0]).toBe(cubetas.flatMap((c) => [...c].reverse()).join(' '));
    expect(errores('radix-pasadas', 0)[1]).toBe(
      pasosCubetas('radix', entrada).at(-1)?.arreglo.join(' '),
    );
    // Empates de las decenas por valor: ordenar cada cubeta de la pasada 2.
    const tras1 = '170 90 802 2 24 45 75 66'.split(' ').map(Number);
    const decenas: number[][] = Array.from({ length: 10 }, () => []);
    for (const x of tras1) decenas[Math.floor(x / 10) % 10]?.push(x);
    expect(errores('radix-pasadas', 1)[0]).toBe(
      decenas.flatMap((c) => [...c].sort((a, b) => a - b)).join(' '),
    );
    expect(errores('radix-pasadas', 2)[0]).toBe('100');
  });
});
