// Pausas de predicción del simulador (PRIMM, Hito 3.3 A2): validación con lista
// blanca y topes, las nueve pausas reales contra su código y sus pasos, y la
// regla pura de cuándo salta una pausa (la que usa la isla).

import { describe, expect, it } from 'vitest';
import {
  ESCENARIOS_MEMORIA,
  type PausaPrediccion,
  type Variante,
} from '../src/engines/escenarios/index.ts';
import { generarPasos } from '../src/engines/memoria.ts';
import {
  ETIQUETA_ENTRE_PREGUNTAS,
  MODO_INICIAL,
  MODOS_RECORRIDO,
  OPCION_MAX,
  PORQUE_MAX,
  PREGUNTA_MAX,
  esModoRecorrido,
  etiquetaGuia,
  pausaAntesDe,
  pausaGuiada,
  respuestaGuia,
  textoEntrePreguntas,
  validarPausas,
} from '../src/lib/pausas.ts';

const opcion = (texto: string) => ({ texto, porque: `Porque ${texto}.` });
const PAUSA: PausaPrediccion = {
  linea: 5,
  pregunta: '¿Qué pasa con delete p;?',
  opciones: [opcion('Se libera el bloque'), opcion('p deja de existir'), opcion('p vale NULL')],
  correcta: 0,
};
const otra = (linea: number): PausaPrediccion => ({ ...PAUSA, linea });
const CONTEXTO = {
  desde: 1,
  hasta: 20,
  relleno: [{ desde: 10, hasta: 12, resumen: 'lee n' }],
  lineasDePasos: [1, 2, 5, 8, 11, 15, 5, 20],
};
const validar = (pausas: unknown): void => {
  validarPausas(pausas as readonly PausaPrediccion[], CONTEXTO, 'prueba');
};
const cambiar = (cambios: Record<string, unknown>): unknown => [{ ...PAUSA, ...cambios }, otra(8)];

describe('validarPausas', () => {
  it('acepta pausas bien escritas y la ausencia de pausas', () => {
    expect(() => {
      validar(undefined);
    }).not.toThrow();
    expect(() => {
      validar([PAUSA, otra(8)]);
    }).not.toThrow();
    expect(() => {
      validar([PAUSA, otra(8), otra(15)]);
    }).not.toThrow();
  });

  it.each([
    ['una sola pausa', [PAUSA]],
    ['cuatro pausas', [PAUSA, otra(8), otra(15), otra(20)]],
    ['no es lista', PAUSA],
    ['línea fuera del código', [PAUSA, otra(21)]],
    ['línea no entera', cambiar({ linea: 5.5 })],
    ['línea como texto', cambiar({ linea: '5' })],
    ['desordenadas', [otra(8), PAUSA]],
    ['línea repetida', [PAUSA, otra(5)]],
    ['línea en un tramo de relleno', [PAUSA, otra(11)]],
    ['línea por la que no pasa ningún paso', [PAUSA, otra(9)]],
    ['línea del primer paso (nunca saldría)', [otra(1), otra(8)]],
    ['una pausa nula', [null, otra(8)]],
    ['pregunta sin «?»', cambiar({ pregunta: 'Qué pasa con delete p' })],
    ['pregunta con comillas', cambiar({ pregunta: '¿Qué hace "delete"?' })],
    ['pregunta con etiqueta', cambiar({ pregunta: '¿Qué hace <b>delete</b>?' })],
    ['pregunta larga', cambiar({ pregunta: `¿${'a'.repeat(PREGUNTA_MAX)}?` })],
    ['pregunta vacía', cambiar({ pregunta: '' })],
    ['dos opciones', cambiar({ opciones: [opcion('Uno'), opcion('Dos')] })],
    [
      'cuatro opciones',
      cambiar({ opciones: [opcion('A1'), opcion('B2'), opcion('C3'), opcion('D4')] }),
    ],
    ['opción repetida', cambiar({ opciones: [opcion('Igual'), opcion('igual'), opcion('Otra')] })],
    [
      'opción larga',
      cambiar({ opciones: [opcion('a'.repeat(OPCION_MAX + 1)), opcion('B'), opcion('C')] }),
    ],
    ['opción sin porqué', cambiar({ opciones: [{ texto: 'Uno' }, opcion('Dos'), opcion('Tres')] })],
    [
      'porqué largo',
      cambiar({
        opciones: [
          { texto: 'Uno', porque: 'a'.repeat(PORQUE_MAX + 1) },
          opcion('Dos'),
          opcion('Tres'),
        ],
      }),
    ],
    ['opción nula', cambiar({ opciones: [null, opcion('Dos'), opcion('Tres')] })],
    ['correcta fuera de rango', cambiar({ correcta: 3 })],
    ['correcta como texto', cambiar({ correcta: '0' })],
  ])('rechaza: %s', (_caso, pausas) => {
    expect(() => {
      validar(pausas);
    }).toThrow(/prueba: pausa inválida/);
  });

  it('la regex del texto recorre una entrada válida y larga sin colgarse', () => {
    // Válida (pasa la lista blanca) y del largo máximo: la regex la recorre entera.
    const larga = `¿${' a,'.repeat((PREGUNTA_MAX - 2) / 3)}?`;
    expect(larga.length).toBeLessThanOrEqual(PREGUNTA_MAX);
    const inicio = Date.now();
    expect(() => {
      validar(cambiar({ pregunta: larga }));
    }).not.toThrow();
    expect(Date.now() - inicio).toBeLessThan(200);
  });
});

describe('pausas del registro de escenarios', () => {
  const conPausas = Object.entries(ESCENARIOS_MEMORIA).flatMap(([id, def]) =>
    (def.variantes as readonly Variante[]).flatMap((v) =>
      v.pausas === undefined ? [] : [{ id: `${id}/${v.id}`, v }],
    ),
  );

  it('los escenarios aprobados tienen sus pausas (tres; dos en factorial, en las pilas de la 1.4 y en las colas de la 1.5), y ningún otro', () => {
    expect(conPausas.map((c) => [c.id, c.v.pausas?.length])).toEqual([
      ['nodo-cadena/correcto', 3],
      ['memoria-basica/correcto', 3],
      ['arreglo-copia/correcto', 3],
      ['vector-crece/correcto', 3],
      // Solo dos líneas de factorial se ejecutan con cualquier n (con 0 o 1 no hay vuelta).
      ['pila-recursion/factorial', 2],
      ['lista-simple/insertar-posicion', 3],
      // 1.4: dos por variante (desapilar en las dos pilas; factorialConPila con cualquier n).
      ['pila-estatica/desapilar', 2],
      ['pila-dinamica/desapilar', 2],
      ['factorial-pila/con-pila', 2],
      // 1.5: dos por variante, en líneas que se ejecutan con cualquier dato.
      ['cola-estatica/lineal-desencolar', 2],
      ['cola-estatica/circular-encolar', 2],
      ['cola-dinamica/desencolar', 2],
      ['bicola/eliminar-fin', 2],
      ['cola-prioridad/encolar', 2],
      ['cola-prioridad/turnos', 2],
    ]);
  });

  it.each(conPausas)('$id: válidas contra su código y sus pasos', ({ id, v }) => {
    const codigo = v.codigo;
    if (codigo.tipo !== 'archivo') throw new Error('una pausa va sobre código de archivo');
    const pasos = generarPasos(v.construir(v.datos?.porDefecto ?? []));
    expect(() => {
      validarPausas(v.pausas, { ...codigo, lineasDePasos: pasos.map((p) => p.linea) }, id);
    }).not.toThrow();
  });

  it.each(conPausas)('$id: la pausa sale aunque cambien «tus datos»', ({ v }) => {
    // Con otros datos (todos en el mínimo, todos en el máximo y mezclados), cada
    // línea sigue teniendo su paso: la pausa sale con cualquier dato válido.
    const limites = v.datos;
    expect(limites).toBeDefined();
    if (limites === undefined) return;
    // Con un rango por valor (potencia: base y exponente), cada uno el suyo.
    const rango = (i: number) => limites.porValor?.[i] ?? limites;
    const { cantidad } = limites;
    const listas = [
      Array.from({ length: cantidad }, (_, i) => rango(i).min),
      Array.from({ length: cantidad }, (_, i) => rango(i).max),
      Array.from({ length: cantidad }, (_, i) => (i % 2 === 0 ? rango(i).min : rango(i).max)),
    ];
    for (const datos of listas) {
      const lineas = generarPasos(v.construir(datos)).map((p) => p.linea);
      for (const p of v.pausas ?? [])
        expect(lineas, `${String(p.linea)} ${String(datos)}`).toContain(p.linea);
    }
  });

  it('la respuesta correcta no está siempre en el mismo lugar', () => {
    const lugares = new Set(conPausas.flatMap((c) => (c.v.pausas ?? []).map((p) => p.correcta)));
    expect([...lugares].sort()).toEqual([0, 1, 2]);
  });
});

describe('pausaAntesDe', () => {
  const lineas = [1, 2, 5, 8, 5, 9];
  const pausas = [otra(5), otra(9)];
  const ninguna = new Set<number>();

  it('pregunta al avanzar de a uno hacia el primer paso de la línea', () => {
    expect(pausaAntesDe(lineas, 1, 2, pausas, ninguna)?.linea).toBe(5);
    expect(pausaAntesDe(lineas, 4, 5, pausas, ninguna)?.linea).toBe(9);
  });

  it('no pregunta en la segunda vez que pasa por la línea (un ciclo)', () => {
    expect(pausaAntesDe(lineas, 3, 4, pausas, ninguna)).toBeUndefined();
  });

  it('no pregunta al saltar con la barra ni al retroceder', () => {
    expect(pausaAntesDe(lineas, 0, 2, pausas, ninguna)).toBeUndefined();
    expect(pausaAntesDe(lineas, 3, 2, pausas, ninguna)).toBeUndefined();
  });

  it('no repite una pausa ya vista en esta pasada', () => {
    expect(pausaAntesDe(lineas, 1, 2, pausas, new Set([5]))).toBeUndefined();
  });

  it('sin pausas, fuera de rango o en una línea sin pausa, no pregunta', () => {
    expect(pausaAntesDe(lineas, 1, 2, undefined, ninguna)).toBeUndefined();
    expect(pausaAntesDe(lineas, 5, 6, pausas, ninguna)).toBeUndefined();
    expect(pausaAntesDe(lineas, 0, 1, pausas, ninguna)).toBeUndefined();
  });
});

// Modo Guiado (Hito 3.4 B): la pregunta clave sale con su respuesta en el primer
// paso de su línea, llegue como llegue, y no frena nada.
describe('pausaGuiada', () => {
  const lineas = [1, 2, 5, 8, 5, 9];
  const pausas = [otra(5), otra(9)];

  it('sale en el primer paso de la línea de una pausa', () => {
    expect(pausaGuiada(lineas, 2, pausas)?.linea).toBe(5);
    expect(pausaGuiada(lineas, 5, pausas)?.linea).toBe(9);
  });

  it('no sale en la segunda vez que pasa por la línea ni en líneas sin pausa', () => {
    expect(pausaGuiada(lineas, 4, pausas)).toBeUndefined();
    expect(pausaGuiada(lineas, 0, pausas)).toBeUndefined();
    expect(pausaGuiada(lineas, 3, pausas)).toBeUndefined();
  });

  it('sin pausas o fuera de rango, no sale', () => {
    expect(pausaGuiada(lineas, 2, undefined)).toBeUndefined();
    expect(pausaGuiada(lineas, 9, pausas)).toBeUndefined();
    expect(pausaGuiada(lineas, -1, pausas)).toBeUndefined();
  });
});

describe('modos de recorrido', () => {
  it('tres modos, Guiado al empezar', () => {
    expect(MODOS_RECORRIDO).toEqual(['guiado', 'practicar', 'continuo']);
    expect(MODO_INICIAL).toBe('guiado');
  });

  it('lista blanca: solo los tres nombres', () => {
    for (const m of MODOS_RECORRIDO) expect(esModoRecorrido(m)).toBe(true);
    for (const otro of ['Guiado', '', 'toString', '__proto__', 1, null, undefined]) {
      expect(esModoRecorrido(otro)).toBe(false);
    }
  });
});

describe('textos de la nota del Guiado', () => {
  it('etiqueta con la línea y respuesta con ✓ y su porqué', () => {
    expect(etiquetaGuia(PAUSA)).toBe('Pregunta clave · Línea 5');
    expect(respuestaGuia(PAUSA)).toBe('✓ Se libera el bloque. Porque Se libera el bloque.');
    expect(respuestaGuia({ ...PAUSA, correcta: 2 })).toBe('✓ p vale NULL. Porque p vale NULL.');
  });

  it('entre preguntas: en qué líneas salen (una, dos o tres)', () => {
    expect(ETIQUETA_ENTRE_PREGUNTAS).toBe('Preguntas clave');
    expect(textoEntrePreguntas([otra(5)])).toBe('Salen con su respuesta al llegar a la línea 5.');
    expect(textoEntrePreguntas([otra(5), otra(9)])).toBe(
      'Salen con su respuesta al llegar a las líneas 5 y 9.',
    );
    expect(textoEntrePreguntas([otra(5), otra(9), otra(12)])).toBe(
      'Salen con su respuesta al llegar a las líneas 5, 9 y 12.',
    );
  });
});
