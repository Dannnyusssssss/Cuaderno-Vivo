// Práctica de la 2.2: las trazas de mezcla (src/engines/trazas/mezcla.ts), cuya
// respuesta sale del motor de mezcla y cuya línea sale del mapa de Mezcla.cpp; los
// síntomas que cuentan los dos «Encuentra el bug», recalculados con una réplica
// del C++ con el fallo; las cifras del quiz y las tarjetas; y que ni el Estudio,
// ni las trampas, ni el quiz, ni el Parsons adelanten la línea de un bug.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { prepararTraza, TRAZAS } from '../src/engines/trazas/index.ts';
import {
  prepararDefinicionMezcla,
  type DefinicionTrazaMezcla,
} from '../src/engines/trazas/mezcla.ts';
import { pasoTrasLinea } from '../src/engines/trazas/ordenacion.ts';
import { pasosMezcla, tramosNaturales, type Cinta } from '../src/engines/mezcla.ts';
import { ESTUDIO_MEZCLA_CPP } from '../src/explicaciones/estudio/mezcla-cpp.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { lineasDeMezcla } from '../src/lib/lineas-mezcla.ts';

const RUTA = 'estructura-de-datos/2-2-ordenacion-externa/mezcla';
const CPP = leerArchivo(RUTA, 'Mezcla.cpp').split('\n');
const MAIN = leerArchivo(RUTA, 'main.cpp').split('\n');
const MDX = readFileSync(
  'src/content/unidades/estructura-de-datos/2-2-ordenacion-externa.mdx',
  'utf8',
);
const [, FRENTE_MDX = ''] = MDX.split(/^---\s*$/m);
const plano = (t: string) => t.replace(/\s+/g, ' ');
const FRENTE = plano(FRENTE_MDX);
const ordenada = (lista: readonly number[]) => [...lista].sort((a, b) => a - b);

/** Lo escrito en una cinta después de la línea `linea` (la vez `vez`), con el motor. */
function cintaTras(
  mezcla: 'directa' | 'natural',
  entrada: readonly number[],
  linea: number,
  vez: number,
  cinta: Cinta,
): number[][] {
  const numero = new Map(lineasDeMezcla(mezcla).map((l) => [l.nombre, l.numero]));
  const pasos = pasosMezcla(mezcla, [...entrada]).map((p) => ({
    ...p,
    numero: numero.get(p.linea) ?? -1,
  }));
  const paso = pasoTrasLinea(pasos, linea, vez);
  if (paso === undefined)
    throw new Error(`la línea ${String(linea)} no corre la vez ${String(vez)}`);
  return paso.cintas[cinta].tramos.map((t) => t.filter((v): v is number => v !== null));
}

const errores = (id: 'mezcla-directa-pasadas' | 'mezcla-natural-tramos', k: number) =>
  TRAZAS[id].preguntas[k]?.errores.map((e) => e.respuesta) ?? [];

describe('trazas de mezcla', () => {
  it('mezcla-directa-pasadas: F2 tras el primer reparto, F tras las pasadas 1 y 2, y el t final', () => {
    const t = prepararTraza('mezcla-directa-pasadas');
    // El código va de la cabecera de directa al cierre de mezclarDirecta: los tres métodos seguidos.
    expect(t.codigo).toMatchObject({ archivo: 'Mezcla.cpp', desde: 29, hasta: 90 });
    expect(CPP[28]).toBe('int Mezcla::directa(int n) {');
    expect(CPP[30]).toContain('for (int t = 1; t < n; t *= 2) {');
    expect(CPP[46]).toContain('while (f >> x) {');
    expect(CPP[89]).toBe('}');
    // 40 15 62 8 33 27 5, t = 1: F1 40 62 33 5 y F2 15 8 27 → pasada 1: 15 40 | 8 62 | 27 33 | 5
    // → t = 2: F1 15 40 | 27 33 y F2 8 62 | 5 → pasada 2: 8 15 40 62 | 5 27 33 → pasada 3, t = 8.
    expect(t.preguntas.map((p) => p.esperada)).toEqual([
      '15 8 27',
      '15 40 8 62 27 33 5',
      '8 15 40 62 5 27 33',
      '8',
    ]);
    expect(t.preguntas[0]?.texto).toMatch(/^Después de la línea 47: ¿qué números hay en F2\.txt\?/);
    expect(t.preguntas[1]?.texto).toMatch(
      /^Después de la línea 31 \(la vez 2\): ¿qué números hay en F\.txt\?/,
    );
    expect(t.preguntas[3]?.texto).toContain('¿cuánto vale t?');
    expect(t.preguntas.every((p) => !p.cadena && !p.expresion)).toBe(true);
  });

  it('mezcla-natural-tramos: F1 tras repartir, F y la cuenta de la pasada 1', () => {
    const t = prepararTraza('mezcla-natural-tramos');
    expect(t.codigo).toMatchObject({ archivo: 'Mezcla.cpp', desde: 92, hasta: 168 });
    expect(CPP[91]).toBe('int Mezcla::natural() {');
    expect(CPP[101]).toContain('} while (tramos > 1);');
    expect(CPP[113]).toContain('while (f >> x) {');
    expect(CPP[167]).toBe('}');
    // Tramos de F: 21 | 10 40 | 23 | 18 48 | 19 → F1 21 23 | 19 (21 y 23 se juntan), F2 10 40 | 18 48
    // → F: 10 21 23 40 | 18 19 48, 2 tramos (no 3).
    expect(t.preguntas.map((p) => p.esperada)).toEqual(['21 23 19', '10 21 23 40 18 19 48', '2']);
    expect(t.preguntas[2]?.texto).toContain('¿cuánto vale tramos?');
  });

  it('cada pregunta señala la línea del motor que dicen su pista y sus errores', () => {
    // Si Mezcla.cpp se corre, el número fijo deja de ser el de esa línea y esto falla
    // (la respuesta cambiaría sola, pero la pista y los errores son texto fijo).
    const nombreDe = (mezcla: 'directa' | 'natural', n: number) =>
      lineasDeMezcla(mezcla).find((l) => l.numero === n)?.nombre;
    const lineas = (id: 'mezcla-directa-pasadas' | 'mezcla-natural-tramos') =>
      TRAZAS[id].preguntas.map((p) => nombreDe(TRAZAS[id].mezcla, p.despuesDeLinea));
    expect(lineas('mezcla-directa-pasadas')).toEqual(['rep', 't', 't', 't']);
    expect(lineas('mezcla-natural-tramos')).toEqual(['rep', 'cuenta', 'cuenta']);
  });

  it('cada traza de mezcla se prepara', () => {
    const deMezcla = Object.entries(TRAZAS).filter(([, d]) => 'mezcla' in d);
    expect(deMezcla.map(([id]) => id)).toEqual(['mezcla-directa-pasadas', 'mezcla-natural-tramos']);
    for (const [id] of deMezcla) {
      expect(prepararTraza(id as keyof typeof TRAZAS).preguntas.length).toBeGreaterThan(0);
    }
    // Las trazas de ordenación siguen siendo solo las de la 2.1 (la clave `algoritmo` no se cruza).
    expect(Object.entries(TRAZAS).filter(([, d]) => 'algoritmo' in d)).toHaveLength(2);
  });

  it('los errores típicos dicen la verdad: cada respuesta equivocada sale del motor', () => {
    const directa = [40, 15, 62, 8, 33, 27, 5];
    // Q1: F1 del mismo reparto, y F partido por la mitad (los 4 primeros a F1).
    expect(errores('mezcla-directa-pasadas', 0)[0]).toBe(
      cintaTras('directa', directa, 47, 1, 'F1').flat().join(' '),
    );
    expect(errores('mezcla-directa-pasadas', 0)[1]).toBe(directa.slice(4).join(' '));
    // Q2: F1 y después F2, sin mezclar; y el final.
    const f1 = cintaTras('directa', directa, 47, 1, 'F1').flat();
    const f2 = cintaTras('directa', directa, 47, 1, 'F2').flat();
    expect(errores('mezcla-directa-pasadas', 1)[0]).toBe([...f1, ...f2].join(' '));
    expect(errores('mezcla-directa-pasadas', 1)[1]).toBe(ordenada(directa).join(' '));
    // Q3: F tras la pasada 1; y la pasada 2 con el último par copiado sin mezclar.
    expect(errores('mezcla-directa-pasadas', 2)[0]).toBe(
      cintaTras('directa', directa, 31, 2, 'F').flat().join(' '),
    );
    const [a1 = [], a2 = []] = cintaTras('directa', directa, 47, 2, 'F1');
    const [b1 = [], b2 = []] = cintaTras('directa', directa, 47, 2, 'F2');
    expect(errores('mezcla-directa-pasadas', 2)[1]).toBe(
      [...ordenada([...a1, ...b1]), ...a2, ...b2].join(' '),
    );
    // Q4: el t de la última pasada (el del reparto de la pasada 3).
    const pasos = pasosMezcla('directa', directa).filter((p) => p.linea === 'rep');
    expect(errores('mezcla-directa-pasadas', 3)[0]).toBe(String(pasos.at(-1)?.variables['t']));

    const natural = [21, 10, 40, 23, 18, 48, 19];
    const tramos = tramosNaturales(natural);
    expect(tramos).toHaveLength(5);
    // Q1: por posición, de a uno (como la directa con t = 1); y F2.
    expect(errores('mezcla-natural-tramos', 0)[0]).toBe(
      natural.filter((_, i) => i % 2 === 0).join(' '),
    );
    expect(errores('mezcla-natural-tramos', 0)[1]).toBe(
      cintaTras('natural', natural, 114, 1, 'F2').flat().join(' '),
    );
    // Q2: el final; y los tramos de F mezclados de dos en dos sin repartir.
    expect(errores('mezcla-natural-tramos', 1)[0]).toBe(ordenada(natural).join(' '));
    const deADos: number[] = [];
    for (let k = 0; k < tramos.length; k += 2) {
      deADos.push(...ordenada([...(tramos[k] ?? []), ...(tramos[k + 1] ?? [])]));
    }
    expect(errores('mezcla-natural-tramos', 1)[1]).toBe(deADos.join(' '));
    // Q3: la mitad de los tramos de F, hacia arriba; y los tramos de F.
    expect(errores('mezcla-natural-tramos', 2)).toEqual([
      String(Math.ceil(tramos.length / 2)),
      String(tramos.length),
    ]);
    // Lo que dice la pista: en F1, 21 y 23 se leen como un solo tramo.
    expect(cintaTras('natural', natural, 114, 1, 'F1')).toEqual([[21, 23], [19]]);
  });

  it('una definición rota detiene el build con su motivo', () => {
    const base = TRAZAS['mezcla-directa-pasadas'] as DefinicionTrazaMezcla;
    const pregunta = base.preguntas[1];
    if (pregunta === undefined) throw new Error('falta la pregunta');
    const con = (cambios: Partial<DefinicionTrazaMezcla>) => () =>
      prepararDefinicionMezcla({ ...base, ...cambios }, 'rota');
    expect(con({ titulo: ' ' })).toThrow(/no tiene título/);
    expect(con({ preguntas: [] })).toThrow(/no tiene preguntas/);
    expect(con({ preguntas: [{ ...pregunta, despuesDeLinea: 12 }] })).toThrow(
      /línea 12 no está en la mezcla directa/,
    );
    expect(con({ preguntas: [{ ...pregunta, despuesDeLinea: 95 }] })).toThrow(
      /no está en la mezcla/,
    );
    expect(con({ preguntas: [{ ...pregunta, vez: 9 }] })).toThrow(/no se ejecuta esa vez/);
    // Una línea del tramo que el motor no señala (la 32) tampoco se ejecuta para la traza.
    expect(con({ preguntas: [{ ...pregunta, despuesDeLinea: 32, vez: 1 }] })).toThrow(
      /no se ejecuta esa vez/,
    );
    expect(con({ preguntas: [{ ...pregunta, pista: '' }] })).toThrow(/no tiene pista/);
    for (const vez of [0, 1.5, -1]) {
      expect(con({ preguntas: [{ ...pregunta, vez }] })).toThrow(/«vez» debe ser un entero/);
    }
    // F2 antes de repartir por primera vez está vacío: no hay nada que escribir.
    expect(
      con({ preguntas: [{ ...pregunta, vez: 1, consulta: { tipo: 'cinta', cinta: 'F2' } }] }),
    ).toThrow(/F2 está vacío/);
    expect(
      con({ preguntas: [{ ...pregunta, consulta: { tipo: 'valor', variable: 'nada' } }] }),
    ).toThrow(/«nada» no existe/);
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
      con({
        preguntas: [
          { ...pregunta, errores: [{ respuesta: '15 40 8 62 27 33 5', significa: 'x' }] },
        ],
      }),
    ).toThrow(/error típico es la respuesta correcta/);
    // La entrada pasa por el borde del motor: fuera de los topes, el build se detiene.
    expect(con({ entrada: [100] })).toThrow();
    expect(con({ entrada: [] })).toThrow();
    expect(con({ entrada: [1, 2, 3, 4, 5, 6, 7, 8, 9] })).toThrow();
  });
});

// --- Los dos «Encuentra el bug»: síntomas recalculados con una réplica del C++ ---

/** repartirNatural: cambia de archivo donde un número baja. */
function repartirNatural(f: readonly number[]): [number[], number[]] {
  const f1: number[] = [];
  const f2: number[] = [];
  let anterior = 0;
  let primero = true;
  let aF1 = true;
  for (const x of f) {
    if (!primero && x < anterior) aF1 = !aF1;
    (aF1 ? f1 : f2).push(x);
    anterior = x;
    primero = false;
  }
  return [f1, f2];
}

/** mezclarNatural; con `bug`, el resto de F2 es `while (hayB)` (línea 160 del .bug). */
function mezclarNatural(f1: readonly number[], f2: readonly number[], bug: boolean) {
  const f: number[] = [];
  let i = 0;
  let j = 0;
  let tramos = 0;
  const hayA = () => i < f1.length;
  const hayB = () => j < f2.length;
  while (hayA() || hayB()) {
    tramos += 1;
    let finA = !hayA();
    let finB = !hayB();
    const deA = () => {
      const a = f1[i] ?? 0;
      f.push(a);
      i += 1;
      finA = !hayA() || (f1[i] ?? 0) < a;
    };
    const deB = () => {
      const b = f2[j] ?? 0;
      f.push(b);
      j += 1;
      finB = !hayB() || (f2[j] ?? 0) < b;
    };
    while (!finA && !finB) {
      if ((f1[i] ?? 0) <= (f2[j] ?? 0)) deA();
      else deB();
    }
    while (!finA) deA();
    while (bug ? hayB() : !finB) deB();
  }
  return { f, tramos };
}

function natural(entrada: readonly number[], bug: boolean): { f: number[]; pasadas: number } {
  let f = [...entrada];
  let pasadas = 0;
  let tramos = 0;
  do {
    const [f1, f2] = repartirNatural(f);
    ({ f, tramos } = mezclarNatural(f1, f2, bug));
    pasadas += 1;
    if (pasadas > 50) throw new Error('no termina');
  } while (tramos > 1);
  return { f, pasadas };
}

/** repartirDirecta(t): tramos 0, 2, 4… a F1 y 1, 3, 5… a F2, con (i / t) % 2. */
function repartirDirecta(f: readonly number[], t: number): [number[], number[]] {
  const f1: number[] = [];
  const f2: number[] = [];
  f.forEach((x, i) => (Math.floor(i / t) % 2 === 0 ? f1 : f2).push(x));
  return [f1, f2];
}

/** mezclarDirecta(t): de a pares, comparando con i < t && j < t y <=, y después los dos restos. */
function mezclarDirecta(f1: readonly number[], f2: readonly number[], t: number): number[] {
  const f: number[] = [];
  let p = 0;
  let q = 0;
  while (p < f1.length || q < f2.length) {
    let i = 0;
    let j = 0;
    while (p < f1.length && q < f2.length && i < t && j < t) {
      if ((f1[p] ?? 0) <= (f2[q] ?? 0)) {
        f.push(f1[p] ?? 0);
        p += 1;
        i += 1;
      } else {
        f.push(f2[q] ?? 0);
        q += 1;
        j += 1;
      }
    }
    for (; p < f1.length && i < t; p += 1, i += 1) f.push(f1[p] ?? 0);
    for (; q < f2.length && j < t; q += 1, j += 1) f.push(f2[q] ?? 0);
  }
  return f;
}

/** directa(m) sobre los n números de la entrada: con el bug de main.cpp, m = n - 1. */
function directa(entrada: readonly number[], m: number): { f: number[]; pasadas: number } {
  let f = [...entrada];
  let pasadas = 0;
  for (let t = 1; t < m; t *= 2) {
    const [f1, f2] = repartirDirecta(f, t);
    f = mezclarDirecta(f1, f2, t);
    pasadas += 1;
  }
  return { f, pasadas };
}

describe('los dos «Encuentra el bug» de la 2.2', () => {
  const bugMezcla = readFileSync(`cpp/${RUTA}/Mezcla.cpp.bug`, 'utf8').split('\n');
  const bugMain = readFileSync(`cpp/${RUTA}/main.cpp.bug`, 'utf8').split('\n');

  it('la línea culpable de cada .bug es la que la réplica cambia', () => {
    expect(bugMezcla[159]?.trimStart()).toMatch(
      /^while \(hayB\) \{\s+\/\/ lo que queda del tramo de F2 ⟦culpable⟧$/,
    );
    expect(CPP[159]?.trimStart()).toMatch(/^while \(!finB\) \{/);
    expect(bugMain[78]?.trim()).toBe('pasadas = m.directa(n - 1); ⟦culpable⟧');
    expect(MAIN[78]?.trim()).toBe('pasadas = m.directa(n);');
  });

  it('las réplicas sin el fallo dan lo mismo que el motor', () => {
    for (const lista of [
      [12, 5, 33, 7, 19, 2, 45, 8],
      [6, 1, 9, 7, 8, 2],
      [12, 5, 33, 7, 19],
      [9, 3],
      [5, 1, 8, 6, 11, 9, 12],
    ]) {
      for (const [alg, r] of [
        ['natural', natural(lista, false)],
        ['directa', directa(lista, lista.length)],
      ] as const) {
        const pasos = pasosMezcla(alg, lista);
        expect(r.pasadas, `${alg} ${lista.join(' ')}`).toBe(pasos.at(-1)?.pasadas);
        expect(r.f).toEqual(ordenada(lista));
      }
    }
  });

  it('Mezcla.cpp.bug: 4 pasadas en vez de 3, y una sola que deja 1 6 7 8 9 2', () => {
    expect(natural([12, 5, 33, 7, 19, 2, 45, 8], true)).toEqual({
      f: [2, 5, 7, 8, 12, 19, 33, 45],
      pasadas: 4,
    });
    expect(natural([6, 1, 9, 7, 8, 2], true)).toEqual({ f: [1, 6, 7, 8, 9, 2], pasadas: 1 });
    expect(FRENTE).toContain(
      'Con 12 5 33 7 19 2 45 8 termina bien, pero en 4 pasadas y no en 3. Con 6 1 9 7 8 2 hace una sola pasada, dice «1 tramo» y deja 1 6 7 8 9 2.',
    );
    // La causa: F2 recibe 1 9 y 2.
    expect(repartirNatural([6, 1, 9, 7, 8, 2])).toEqual([
      [6, 7, 8],
      [1, 9, 2],
    ]);
    expect(FRENTE).toContain('F2 recibe 1 9 y 2: tras 1 6 7 8 copia el 9 y también el 2');
  });

  it('main.cpp.bug: con 8 números bien; con 12 5 33 7 19, 2 pasadas; con 9 3, ninguna', () => {
    const ocho = [12, 5, 33, 7, 19, 2, 45, 8];
    expect(directa(ocho, ocho.length - 1)).toEqual({ f: ordenada(ocho), pasadas: 3 });
    expect(directa([12, 5, 33, 7, 19], 4)).toEqual({ f: [5, 7, 12, 33, 19], pasadas: 2 });
    expect(directa([9, 3], 1)).toEqual({ f: [9, 3], pasadas: 0 });
    expect(FRENTE).toContain(
      'Con la directa y 8 números sale bien, en 3 pasadas. Con 12 5 33 7 19 hace 2 pasadas y termina en 5 7 12 33 19; con 9 3, ninguna.',
    );
  });

  it('los textos del Estudio, las trampas, el quiz, el Parsons y las tarjetas no nombran la línea de un bug', () => {
    const fallos = [/while \(hayB\)/, /while \(!finB\)/, /directa\(n - 1\)/, /directa\(n\)/];
    const estudio = JSON.stringify(ESTUDIO_MEZCLA_CPP.tramos.map((t) => ({ ...t, lineas: [] })));
    for (const f of fallos) expect(estudio).not.toMatch(f);
    // Todo el frontmatter salvo los dos bugs (su causa sí lo dice, después de responder).
    const sinBugs = FRENTE.replace(/ bugs: .*? propuestos: /, ' propuestos: ');
    expect(sinBugs.length).toBeLessThan(FRENTE.length);
    for (const f of fallos) expect(sinBugs).not.toMatch(f);
  });

  it('las cifras del quiz y las tarjetas salen del motor', () => {
    expect(tramosNaturales([4, 9, 2, 7, 8, 1])).toHaveLength(3);
    expect(repartirNatural([3, 1, 7, 5, 9])[0]).toEqual([3, 5, 9]);
    expect(natural([3, 1, 7, 5, 9], false).pasadas).toBe(1);
    expect(tramosNaturales([12, 5, 33, 7, 19])).toEqual([[12], [5, 33], [7, 19]]);
    const ejemplo = pasosMezcla('directa', [12, 5, 33, 7, 19, 2, 45, 8]);
    expect(
      ejemplo.filter((p) => Object.values(p.cintas).some((c) => c.escribe !== null)),
    ).toHaveLength(48);
    expect(pasosMezcla('directa', [1, 2, 3, 4, 5, 6]).at(-1)?.pasadas).toBe(3);
    // (6 / 2) % 2 = 1: la posición 6 va a F2 con t = 2.
    expect(Math.floor(6 / 2) % 2).toBe(1);
    expect(FRENTE).toContain("correcta: 1 explicacion: 'Con t = 2, las posiciones van de a dos");
  });
});
