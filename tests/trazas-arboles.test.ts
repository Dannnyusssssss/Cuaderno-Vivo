// Trazas de árboles (src/engines/trazas/arboles.ts): «la vez k» cuenta rachas y
// cada definición mal escrita detiene el build con un mensaje que dice qué
// falla. Las tres trazas registradas se prueban en trazas.test.ts y en
// comparacion-arboles.test.ts; aquí, las reglas con entradas que deben fallar.

import { describe, expect, it } from 'vitest';
import {
  prepararDefinicionArbol,
  rachaDeLinea,
  type DefinicionTrazaArbol,
  type PreguntaTrazaArbol,
} from '../src/engines/trazas/arboles.ts';
import { TRAZAS } from '../src/engines/trazas/index.ts';

const ABB: DefinicionTrazaArbol = TRAZAS['abb-eliminar-casos'];
const B: DefinicionTrazaArbol = TRAZAS['arbol-b-division'];

const pregunta = (p: Partial<PreguntaTrazaArbol> = {}): PreguntaTrazaArbol => ({
  despuesDeLinea: 51,
  consulta: { tipo: 'raiz' },
  pista: 'Una pista.',
  ...p,
});

const conPreguntas = (
  def: DefinicionTrazaArbol,
  preguntas: readonly PreguntaTrazaArbol[],
): DefinicionTrazaArbol => ({ ...def, preguntas });

describe('rachaDeLinea', () => {
  const pasos = [3, 5, 5, 7, 5, 3, 5].map((numero, i) => ({ numero, i }));

  it('cuenta rachas de pasos seguidos, no pasos', () => {
    expect(rachaDeLinea(pasos, 5)?.map((p) => p.i)).toEqual([1, 2]);
    expect(rachaDeLinea(pasos, 5, 2)?.map((p) => p.i)).toEqual([4]);
    expect(rachaDeLinea(pasos, 5, 3)?.map((p) => p.i)).toEqual([6]);
    expect(rachaDeLinea(pasos, 3, 2)?.map((p) => p.i)).toEqual([5]);
  });

  it('da undefined si la línea no se ejecuta esa vez o nunca', () => {
    expect(rachaDeLinea(pasos, 5, 4)).toBeUndefined();
    expect(rachaDeLinea(pasos, 9)).toBeUndefined();
    expect(rachaDeLinea(pasos, 5, 0)).toBeUndefined();
  });
});

describe('prepararDefinicionArbol: lo que detiene el build', () => {
  it('una definición correcta da la respuesta del último paso de la racha', () => {
    // Eliminar el 15 (hoja): la línea 51 se ve dos veces seguidas (marcado y quitado).
    const t = prepararDefinicionArbol(
      conPreguntas(ABB, [pregunta({ consulta: { tipo: 'preorden' } })]),
      'prueba',
    );
    expect(t.preguntas[0]?.esperada).toBe('45 25 35 30 70 60 65 85');
  });

  it.each([
    ['sin pista', [pregunta({ pista: '  ' })], /no tiene pista/],
    ['vez 0', [pregunta({ vez: 0 })], /«vez» debe ser un entero desde 1/],
    ['vez no entera', [pregunta({ vez: 1.5 })], /«vez» debe ser un entero desde 1/],
    [
      'línea fuera de lo mostrado',
      [pregunta({ despuesDeLinea: 30 })],
      /no está en lo que se muestra/,
    ],
    ['vez que no llega', [pregunta({ vez: 9 })], /no se ejecuta esa vez/],
    [
      'fe de una clave que no está',
      [pregunta({ consulta: { tipo: 'fe', clave: 99 } })],
      /no está en un solo nodo/,
    ],
    [
      'consulta de árbol B en un ABB',
      [pregunta({ consulta: { tipo: 'nodo', clave: 45 } })],
      /se pregunta por la raíz, el preorden o un fe/,
    ],
    [
      'error típico igual a la respuesta',
      [pregunta({ errores: [{ respuesta: '45', significa: 'x' }] })],
      /un error típico es la respuesta correcta/,
    ],
    [
      'dos errores típicos iguales',
      [
        pregunta({
          errores: [
            { respuesta: '25', significa: 'x' },
            { respuesta: ' 25 ', significa: 'y' },
          ],
        }),
      ],
      /dos errores típicos dicen lo mismo/,
    ],
    [
      'pregunta repetida',
      [pregunta(), pregunta({ pista: 'Otra pista.' })],
      /repite una pregunta anterior/,
    ],
  ] as const)('ABB: %s', (_caso, preguntas, mensaje) => {
    expect(() => prepararDefinicionArbol(conPreguntas(ABB, preguntas), 'prueba')).toThrow(mensaje);
  });

  it('ABB: una racha que junta dos llamadas de la recursión', () => {
    // Para quitar el 15 se baja dos veces por la línea 45 (r = 45 y r = 25), seguidas.
    const def: DefinicionTrazaArbol = {
      ...ABB,
      operaciones: [{ tipo: 'eliminar', clave: 15 }],
      preguntas: [pregunta({ despuesDeLinea: 45 })],
    };
    expect(() => prepararDefinicionArbol(def, 'prueba')).toThrow(/junta dos llamadas distintas/);
  });

  it('ABB con orden m y árbol B sin él', () => {
    expect(() => prepararDefinicionArbol({ ...ABB, m: 3 }, 'prueba')).toThrow(
      /solo el árbol B tiene orden/,
    );
    const sinOrden: DefinicionTrazaArbol = {
      titulo: B.titulo,
      arbol: B.arbol,
      claves: B.claves,
      desde: B.desde,
      hasta: B.hasta,
      guia: B.guia,
      preguntas: B.preguntas,
    };
    expect(() => prepararDefinicionArbol(sinOrden, 'prueba')).toThrow(/necesita su orden m/);
  });

  it('árbol B: el fe no se pregunta', () => {
    const [primera] = B.preguntas;
    if (primera === undefined) throw new Error('la traza del árbol B no tiene preguntas');
    const def = conPreguntas(B, [{ ...primera, consulta: { tipo: 'fe', clave: 20 } }]);
    expect(() => prepararDefinicionArbol(def, 'prueba')).toThrow(
      /en el árbol B se pregunta por la raíz o por un nodo/,
    );
  });

  it('sin título o sin preguntas', () => {
    expect(() => prepararDefinicionArbol({ ...ABB, titulo: ' ' }, 'prueba')).toThrow(
      /no tiene título/,
    );
    expect(() => prepararDefinicionArbol(conPreguntas(ABB, []), 'prueba')).toThrow(
      /no tiene preguntas/,
    );
  });
});
